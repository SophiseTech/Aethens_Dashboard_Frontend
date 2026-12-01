import PropTypes from 'prop-types';
import { Alert, Modal, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import useFeeReminderHistory from '@hooks/useFeeReminderHistory';
import { ReminderStatusTag } from '@pages/Dashboard/ManagerWidgets/FeeReminderAction';

const MODE_TAGS = {
  single: { label: 'Single', color: 'blue' },
  bulk: { label: 'Bulk', color: 'purple' },
};

const columns = [
  {
    title: 'Sent At',
    dataIndex: 'sentAt',
    key: 'sentAt',
    render: (date) => dayjs(date).format('DD MMM YYYY, hh:mm A'),
  },
  { title: 'Sent By', dataIndex: 'sentBy', key: 'sentBy', render: (name) => name || '—' },
  {
    title: 'Mode',
    dataIndex: 'mode',
    key: 'mode',
    render: (mode) => <Tag color={MODE_TAGS[mode]?.color}>{MODE_TAGS[mode]?.label || mode}</Tag>,
  },
  { title: 'Due Month', dataIndex: 'dueMonth', key: 'dueMonth', render: (date) => dayjs(date).format('MMM YYYY') },
  {
    title: 'Amount',
    dataIndex: 'amount',
    key: 'amount',
    render: (amount) => `₹${Math.round(amount || 0).toLocaleString('en-IN')}`,
  },
  {
    title: 'Delivery',
    dataIndex: 'status',
    key: 'status',
    render: (status, row) => (status ? <ReminderStatusTag status={status} error={row.errorMessage} /> : '—'),
  },
];

// Every fee reminder sent to one student. Mounted only while open.
function FeeReminderHistoryModal({ student, onClose }) {
  const { history, loading, error } = useFeeReminderHistory(student.studentId);

  return (
    <Modal title={`Reminder History — ${student.studentName || ''}`} open width={720} onCancel={onClose} footer={null}>
      {error && <Alert className='mb-3' type='error' showIcon message={error} />}
      <Table size='small' rowKey='_id' loading={loading} dataSource={history} columns={columns} pagination={false} scroll={{ y: 360 }} />
    </Modal>
  );
}

FeeReminderHistoryModal.propTypes = {
  student: PropTypes.shape({
    studentId: PropTypes.string.isRequired,
    studentName: PropTypes.string,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};

export default FeeReminderHistoryModal;
