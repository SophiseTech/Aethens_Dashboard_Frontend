import PropTypes from 'prop-types';
import { Alert, Button, Checkbox, Modal, Popconfirm, Table, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import useMaterialReminder, { MATERIAL_ROW_STATUS } from '@hooks/useMaterialReminder';

const { Text } = Typography;

const formatCurrency = (amount) => `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;

// Materials reminder dialog: every student with unpaid material bills, one checkbox per
// row. Opened from the dashboard's Materials Due card and the Bills page. All list logic
// is in useMaterialReminder.
function MaterialReminderModal({ onClose }) {
  const {
    rows, summary, loading, loadError, templateProblem,
    includeAll, setIncludeAll, setCheckedKeys, canSend, sending, send,
  } = useMaterialReminder();

  const onSend = async () => {
    if (await send()) onClose();
  };

  const columns = [
    {
      title: 'Student',
      dataIndex: 'studentName',
      key: 'studentName',
    },
    {
      title: 'Unpaid Bills',
      dataIndex: 'billCount',
      key: 'billCount',
      width: 110,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount) => formatCurrency(amount),
    },
    {
      title: 'Last Reminded',
      dataIndex: 'reminder',
      key: 'reminder',
      render: (reminder) => {
        if (!reminder) return <Text type='secondary'>Never</Text>;
        return (
          <span>
            {dayjs(reminder.lastSentAt).format('DD MMM, hh:mm A')}
            {reminder.lastStatus && <Tag className='ml-1'>{reminder.lastStatus}</Tag>}
          </span>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status, row) => {
        const tag = MATERIAL_ROW_STATUS[status];
        const tip = status === 'blocked' ? row.problems.join('. ') : null;
        return (
          <Tooltip title={tip}>
            <Tag color={tag.color}>{tag.label}</Tag>
          </Tooltip>
        );
      },
    },
  ];

  return (
    <Modal
      title='Materials Reminder'
      open
      width={820}
      onCancel={onClose}
      footer={[
        <Button key='cancel' onClick={onClose}>Cancel</Button>,
        <Popconfirm
          key='send'
          title={`Send ${summary.checked} WhatsApp reminder(s)?`}
          description={`Total pending ${formatCurrency(summary.amount)}`}
          okText='Send'
          onConfirm={onSend}
          disabled={!canSend}
        >
          <Button type='primary' loading={sending} disabled={!canSend}>
            Send to {summary.checked} student{summary.checked === 1 ? '' : 's'} ({formatCurrency(summary.amount)})
          </Button>
        </Popconfirm>,
      ]}
    >
      {loadError && <Alert className='mb-3' type='error' showIcon message={loadError} />}
      {templateProblem && <Alert className='mb-3' type='warning' showIcon message={templateProblem} />}

      <div className='flex flex-wrap items-center justify-between gap-2 mb-3'>
        <Checkbox checked={includeAll} onChange={(e) => setIncludeAll(e.target.checked)}>
          Include students already reminded today
        </Checkbox>
        <Text type='secondary' className='text-xs'>
          {summary.checked} selected · {summary.remindedToday} reminded today · {summary.blocked} can&apos;t send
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
        rowSelection={{
          selectedRowKeys: rows.filter((row) => row.checked).map((row) => row.key),
          onChange: setCheckedKeys,
          getCheckboxProps: (row) => ({ disabled: row.status !== 'ready' }),
        }}
        rowClassName={(row) => (row.status === 'ready' ? '' : 'opacity-60')}
      />
      <Text type='secondary' className='block mt-2 text-xs'>
        Each checked student gets one message for their total unpaid material bills. Reminders are queued and sent over the next few minutes.
      </Text>
    </Modal>
  );
}

MaterialReminderModal.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default MaterialReminderModal;
