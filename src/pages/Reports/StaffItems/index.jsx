import { Card, DatePicker, Table, Typography, Tag, Button, Select, Input, Segmented } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import Title from '@components/layouts/Title';
import useOutstandingStaffItems from '@hooks/useOutstandingStaffItems';
import { formatDate } from '@utils/helper';
import { STAFF_ROLES } from '@utils/constants';

const { Text } = Typography;

const roleLabel = (role = '') =>
  role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

// Long-held items are the ones to chase: amber after 30 days, red after 90.
const daysHeldTag = (days) => {
  const color = days >= 90 ? 'red' : days >= 30 ? 'orange' : 'default';
  return <Tag color={color}>{days} day{days === 1 ? '' : 's'}</Tag>;
};

const StaffNameCell = ({ name, status }) => (
  <div>
    <div>{name}</div>
    {status !== 'active' && <Tag color="default">Inactive</Tag>}
  </div>
);

const itemColumns = [
  { title: 'Item', dataIndex: 'itemName', key: 'itemName' },
  { title: 'Serial / Tag', dataIndex: 'serialNo', key: 'serialNo', render: (v) => v || '-' },
  { title: 'Qty', dataIndex: 'quantity', key: 'quantity' },
  { title: 'Issued', dataIndex: 'issuedDate', key: 'issuedDate', render: (d) => formatDate(d) },
  { title: 'Days Held', dataIndex: 'daysHeld', key: 'daysHeld', render: daysHeldTag },
  { title: 'Notes', dataIndex: 'notes', key: 'notes', render: (v) => v || '-' },
];

const flatColumns = [
  {
    title: 'Staff',
    key: 'staff',
    render: (_, r) => <StaffNameCell name={r.staffName} status={r.staffStatus} />,
  },
  { title: 'Role', dataIndex: 'staffRole', key: 'staffRole', render: roleLabel },
  { title: 'Branch', dataIndex: 'centreName', key: 'centreName', render: (v) => v || '-' },
  ...itemColumns,
];

const groupColumns = [
  {
    title: 'Staff',
    key: 'staff',
    render: (_, g) => <StaffNameCell name={g.staffName} status={g.staffStatus} />,
  },
  { title: 'Role', dataIndex: 'staffRole', key: 'staffRole', render: roleLabel },
  { title: 'Branch', dataIndex: 'centreName', key: 'centreName', render: (v) => v || '-' },
  { title: 'Items', dataIndex: 'count', key: 'count' },
];

function StaffItemReports() {
  const {
    items,
    groups,
    total,
    loading,
    downloading,
    itemTypes,
    filters,
    applyFilters,
    view,
    setView,
    download,
  } = useOutstandingStaffItems();

  return (
    <Title title="Staff Item Reports">
      <Card title="Outstanding Staff Items">
        <Text type="secondary">
          Devices and belongings issued to staff that have not been marked as returned.
        </Text>

        <div className="flex flex-wrap gap-3 items-end mt-4 mb-4">
          <div>
            <label className="text-sm font-semibold block mb-2">Role</label>
            <Select
              allowClear
              placeholder="All roles"
              style={{ minWidth: 180 }}
              value={filters.role}
              onChange={(role) => applyFilters({ role })}
              options={STAFF_ROLES.map((r) => ({ value: r, label: roleLabel(r) }))}
            />
          </div>
          <div>
            <label className="text-sm font-semibold block mb-2">Item</label>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="All items"
              style={{ minWidth: 180 }}
              value={filters.itemTypeId}
              onChange={(itemTypeId) => applyFilters({ itemTypeId })}
              options={itemTypes.map((t) => ({ value: t._id, label: t.name }))}
            />
          </div>
          <div>
            <label className="text-sm font-semibold block mb-2">Staff name</label>
            <Input.Search
              allowClear
              placeholder="Search staff"
              style={{ width: 220 }}
              defaultValue={filters.staffSearch}
              onSearch={(staffSearch) => applyFilters({ staffSearch: staffSearch || '' })}
            />
          </div>
          <div>
            <label className="text-sm font-semibold block mb-2">Issued on or before</label>
            <DatePicker
              format="DD MMM YYYY"
              value={filters.issuedBefore ? dayjs(filters.issuedBefore) : null}
              onChange={(date) => applyFilters({ issuedBefore: date || null })}
            />
          </div>
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { label: 'List', value: 'list' },
              { label: 'By staff', value: 'staff' },
            ]}
          />
          <Button
            icon={<DownloadOutlined />}
            loading={downloading}
            disabled={!items.length}
            onClick={download}
          >
            Download
          </Button>
        </div>

        <Text type="secondary" className="block mb-2">
          {total} item{total === 1 ? '' : 's'} outstanding
        </Text>

        {view === 'list' ? (
          <Table
            rowKey="_id"
            columns={flatColumns}
            dataSource={items}
            loading={loading}
            pagination={{ pageSize: 20 }}
            scroll={{ x: true }}
          />
        ) : (
          <Table
            rowKey="_id"
            columns={groupColumns}
            dataSource={groups}
            loading={loading}
            pagination={{ pageSize: 20 }}
            scroll={{ x: true }}
            expandable={{
              expandedRowRender: (g) => (
                <Table
                  rowKey="_id"
                  size="small"
                  columns={itemColumns}
                  dataSource={g.items}
                  pagination={false}
                />
              ),
            }}
          />
        )}
      </Card>
    </Title>
  );
}

export default StaffItemReports;
