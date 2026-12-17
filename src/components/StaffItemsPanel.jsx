import { useState } from "react";
import { Button, Card, Modal, Popconfirm, Segmented, Space, Table, Tag, Typography, Form } from "antd";
import { PlusOutlined, EditOutlined, RollbackOutlined, UndoOutlined, DeleteOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import PropTypes from "prop-types";
import useStaffItems from "@hooks/useStaffItems";
import CustomForm from "@components/form/CustomForm";
import CustomInput from "@components/form/CustomInput";
import CustomDatePicker from "@components/form/CustomDatePicker";
import CustomAutoComplete from "@components/form/CustomAutoComplete";
import CustomTextArea from "@components/form/CustomTextArea";
import CustomSubmit from "@components/form/CustomSubmit";
import { formatDate } from "@utils/helper";

const { Text } = Typography;
const DATE_FORMAT = "YYYY-MM-DD";

// Form values -> API payload. The item name is a tag list (one entry) in allowNew mode.
const toItemName = (value) => (Array.isArray(value) ? value[0] : value)?.trim();

const daysBetween = (from, to = new Date()) =>
  dayjs(to).startOf("day").diff(dayjs(from).startOf("day"), "day");

// Items issued to one staff member. Read-only unless the user has staff_item:write / :delete.
function StaffItemsPanel({ staffId }) {
  const {
    items,
    types,
    loading,
    submitting,
    view,
    setView,
    canWrite,
    canDelete,
    assign,
    update,
    markReturned,
    reopen,
    remove,
  } = useStaffItems(staffId);

  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [returning, setReturning] = useState(null);

  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const [returnForm] = Form.useForm();

  const typeOptions = types.map((t) => ({ label: t.name, value: t.name }));

  const openAdd = () => {
    addForm.resetFields();
    addForm.setFieldsValue({ issuedDate: dayjs(), quantity: 1 });
    setAddOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    editForm.setFieldsValue({
      itemName: [row.itemName],
      serialNo: row.serialNo,
      quantity: row.quantity,
      issuedDate: dayjs(row.issuedDate),
      notes: row.notes,
    });
  };

  const openReturn = (row) => {
    setReturning(row);
    returnForm.setFieldsValue({ returnedDate: dayjs() });
  };

  const handleAdd = async (values) => {
    const ok = await assign({
      itemName: toItemName(values.itemName),
      serialNo: values.serialNo,
      quantity: values.quantity,
      issuedDate: values.issuedDate?.format(DATE_FORMAT),
      notes: values.notes,
    });
    if (ok) setAddOpen(false);
    return ok;
  };

  const handleEdit = async (values) => {
    const ok = await update(editing._id, {
      itemName: toItemName(values.itemName),
      serialNo: values.serialNo,
      quantity: values.quantity,
      issuedDate: values.issuedDate?.format(DATE_FORMAT),
      notes: values.notes,
    });
    if (ok) setEditing(null);
    return ok;
  };

  const handleReturn = async (values) => {
    const ok = await markReturned(returning._id, {
      returnedDate: values.returnedDate?.format(DATE_FORMAT),
      returnNotes: values.returnNotes,
    });
    if (ok) setReturning(null);
    return ok;
  };

  const columns = [
    {
      title: "",
      key: "actions",
      render: (_, r) => (
        <Space size="small" wrap>
          {canWrite && (
            <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} aria-label="Edit" />
          )}
          {canWrite && r.status === "issued" && (
            <Button size="small" icon={<RollbackOutlined />} onClick={() => openReturn(r)}>
              Returned
            </Button>
          )}
          {canWrite && r.status === "returned" && (
            <Button
              size="small"
              icon={<UndoOutlined />}
              loading={submitting}
              onClick={() => reopen(r._id)}
            >
              Reopen
            </Button>
          )}
          {canDelete && (
            <Popconfirm
              title="Delete this entry?"
              description="This removes it permanently. Only the audit log keeps a record."
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => remove(r._id)}
            >
              <Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete" />
            </Popconfirm>
          )}
        </Space>
      ),
    },
    { title: "Item", dataIndex: "itemName", key: "itemName" },
    { title: "Serial / Tag", dataIndex: "serialNo", key: "serialNo", render: (v) => v || "-" },
    { title: "Qty", dataIndex: "quantity", key: "quantity" },
    { title: "Issued", dataIndex: "issuedDate", key: "issuedDate", render: (d) => formatDate(d) },
    {
      title: "Status",
      key: "status",
      render: (_, r) =>
        r.status === "returned" ? (
          <Tag>Returned {r.returnedDate ? formatDate(r.returnedDate) : ""}</Tag>
        ) : (
          <Tag color="orange">{daysBetween(r.issuedDate)} days held</Tag>
        ),
    },
  ];

  const itemFields = (
    <>
      <CustomAutoComplete
        name="itemName"
        label="Item"
        placeholder="Pick an item or type a new one"
        options={typeOptions}
        allowNew
      />
      <CustomInput name="serialNo" label="Serial / Tag" required={false} />
      <CustomInput
        name="quantity"
        label="Quantity"
        type="number"
        required={false}
        inputProps={{ min: 1, max: 999 }}
      />
      <CustomDatePicker name="issuedDate" label="Issued on" required={false} />
      <CustomTextArea name="notes" label="Notes" required={false} />
    </>
  );

  return (
    <Card
      size="small"
      title="Issued items"
      extra={
        canWrite && (
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={openAdd}>
            Add item
          </Button>
        )
      }
    >
      <Segmented
        size="small"
        className="mb-3"
        value={view}
        onChange={setView}
        options={[
          { label: "Outstanding", value: "outstanding" },
          { label: "All", value: "all" },
        ]}
      />

      <Table
        rowKey="_id"
        size="small"
        columns={columns}
        dataSource={items}
        loading={loading}
        pagination={false}
        scroll={{ x: true }}
        locale={{ emptyText: <Text type="secondary">No items</Text> }}
      />

      <Modal title="Add item" open={addOpen} onCancel={() => setAddOpen(false)} footer={null} destroyOnClose>
        <CustomForm form={addForm} action={handleAdd} resetOnFinish={false}>
          {itemFields}
          <CustomSubmit label="Save" loading={submitting} fullWidth />
        </CustomForm>
      </Modal>

      <Modal title="Edit item" open={!!editing} onCancel={() => setEditing(null)} footer={null} destroyOnClose>
        <CustomForm form={editForm} action={handleEdit} resetOnFinish={false}>
          {itemFields}
          <CustomSubmit label="Save changes" loading={submitting} fullWidth />
        </CustomForm>
      </Modal>

      <Modal
        title={`Mark returned: ${returning?.itemName ?? ""}`}
        open={!!returning}
        onCancel={() => setReturning(null)}
        footer={null}
        destroyOnClose
      >
        <CustomForm form={returnForm} action={handleReturn} resetOnFinish={false}>
          <CustomDatePicker name="returnedDate" label="Returned on" />
          <CustomTextArea name="returnNotes" label="Return notes" required={false} />
          <CustomSubmit label="Mark returned" loading={submitting} fullWidth />
        </CustomForm>
      </Modal>
    </Card>
  );
}

StaffItemsPanel.propTypes = {
  staffId: PropTypes.string,
};

export default StaffItemsPanel;
