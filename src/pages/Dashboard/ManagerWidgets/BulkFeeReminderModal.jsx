import PropTypes from 'prop-types';
import { Alert, Button, Checkbox, Modal, Popconfirm, Table, Tag, Tooltip, Typography } from 'antd';
import { DeleteOutlined, UndoOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import useBulkFeeReminder, { BULK_ROW_STATUS } from '@hooks/useBulkFeeReminder';
import { FEE_TYPE_TAGS } from '@utils/feeDues';

const { Text } = Typography;

const formatCurrency = (amount) => `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;

// Bulk fee reminder dialog for the month selected in the Fee KPI "Due" list. Mounted
// only while open; all list logic is in useBulkFeeReminder.
function BulkFeeReminderModal({ month, monthKey, onClose }) {
  const {
    rows, summary, loading, loadError, templateProblem,
    includeAll, setIncludeAll, toggleRemoved, canSend, sending, send,
  } = useBulkFeeReminder(monthKey);

  const onSend = async () => {
    if (await send()) onClose();
  };

  const columns = [
    {
      title: 'Student',
      dataIndex: 'studentName',
      key: 'studentName',
      render: (name, row) => <Text delete={row.status === 'removed'}>{name}</Text>,
    },
    {
      title: 'Type',
      dataIndex: 'types',
      key: 'types',
      render: (types = []) => types.map((type) => (
        <Tag key={type} color={FEE_TYPE_TAGS[type]?.color}>{FEE_TYPE_TAGS[type]?.label || type}</Tag>
      )),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount, row) => (
        <>
          {formatCurrency(amount)}
          {row.carriedOver && <Tag color='volcano' className='ml-1'>Carried Over</Tag>}
        </>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status, row) => {
        const tag = BULK_ROW_STATUS[status];
        let tip = null;
        if (status === 'blocked') tip = row.problems.join('. ');
        else if (row.reminder?.sentToday) tip = `Reminded today at ${dayjs(row.reminder.lastSentAt).format('hh:mm A')}${row.reminder.lastSentBy ? ` by ${row.reminder.lastSentBy}` : ''}${row.reminder.lastStatus ? ` — ${row.reminder.lastStatus}` : ''}`;
        return (
          <Tooltip title={tip}>
            <span>
              <Tag color={tag.color}>{tag.label}</Tag>
              {status === 'ready' && row.reminder?.sentToday && <Tag color='orange'>Resend</Tag>}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: '',
      key: 'action',
      width: 48,
      render: (_, row) => (
        <Tooltip title={row.status === 'removed' ? 'Add back to the send list' : 'Remove from the send list'}>
          <Button
            size='small'
            type='text'
            danger={row.status !== 'removed'}
            icon={row.status === 'removed' ? <UndoOutlined /> : <DeleteOutlined />}
            onClick={() => toggleRemoved(row.studentId)}
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <Modal
      title={`Bulk Fee Reminder — ${month.format('MMM YYYY')}`}
      open
      width={760}
      onCancel={onClose}
      footer={[
        <Button key='cancel' onClick={onClose}>Cancel</Button>,
        <Popconfirm
          key='send'
          title={`Send ${summary.ready} WhatsApp reminder(s)?`}
          description={`Total due ${formatCurrency(summary.amount)}`}
          okText='Send'
          onConfirm={onSend}
          disabled={!canSend}
        >
          <Button type='primary' loading={sending} disabled={!canSend}>
            Send to {summary.ready} student{summary.ready === 1 ? '' : 's'}
          </Button>
        </Popconfirm>,
      ]}
    >
      {loadError && <Alert className='mb-3' type='error' showIcon message={loadError} />}
      {templateProblem && <Alert className='mb-3' type='warning' showIcon message={templateProblem} />}

      <div className='flex flex-wrap items-center justify-between gap-2 mb-3'>
        <Checkbox checked={includeAll} onChange={(e) => setIncludeAll(e.target.checked)}>
          Include all students (also resend to those already reminded today)
        </Checkbox>
        <Text type='secondary' className='text-xs'>
          {summary.ready} to send · {summary.remindedToday} reminded today · {summary.blocked} can&apos;t send · {summary.removed} removed
        </Text>
      </div>

      <Table
        size='small'
        rowKey='key'
        loading={loading}
        dataSource={rows}
        columns={columns}
        pagination={false}
        scroll={{ y: 360 }}
        rowClassName={(row) => (row.status === 'ready' ? '' : 'opacity-60')}
      />
      <Text type='secondary' className='block mt-2 text-xs'>
        Reminders are queued and sent over the next few minutes. Each student gets one message for their total due this month.
      </Text>
    </Modal>
  );
}

BulkFeeReminderModal.propTypes = {
  month: PropTypes.object.isRequired, // dayjs
  monthKey: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default BulkFeeReminderModal;
