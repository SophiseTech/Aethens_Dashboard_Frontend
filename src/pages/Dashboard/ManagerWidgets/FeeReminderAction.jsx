import PropTypes from 'prop-types';
import { Button, Space, Tag, Tooltip } from 'antd';
import { HistoryOutlined, MessageOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { MESSAGE_STATUS_COLORS } from '@utils/whatsappMessageStatus';

const formatSentAt = (date) => dayjs(date).format('DD MMM, hh:mm A');

// "Reminder" + history buttons for a Fee KPI row. The reminder button is disabled once
// the student was reminded today (the server enforces the same rule); the history
// button shows when any reminder was ever sent. `reminder` is the row's server summary:
// { lastSentAt, lastSentBy, count, sentToday }.
function FeeReminderAction({ reminder, disabledReason, onSend, onHistory, canSend }) {
  const sentToday = Boolean(reminder?.sentToday);
  const blockedReason = sentToday
    ? `Already reminded today (${formatSentAt(reminder.lastSentAt)}${reminder.lastSentBy ? ` by ${reminder.lastSentBy}` : ''})`
    : disabledReason;

  return (
    <Space size={4} onClick={(e) => e.stopPropagation()}>
      {canSend && (
        <Tooltip title={blockedReason}>
          <Button size='small' icon={<MessageOutlined />} disabled={Boolean(blockedReason)} onClick={onSend}>
            {sentToday ? 'Reminded' : 'Reminder'}
          </Button>
        </Tooltip>
      )}
      {reminder?.count > 0 && (
        <Tooltip title={`${reminder.count} reminder(s) sent — view history`}>
          <Button size='small' type='text' icon={<HistoryOutlined />} onClick={onHistory} />
        </Tooltip>
      )}
    </Space>
  );
}

FeeReminderAction.propTypes = {
  reminder: PropTypes.shape({
    lastSentAt: PropTypes.string,
    lastSentBy: PropTypes.string,
    count: PropTypes.number,
    sentToday: PropTypes.bool,
    lastStatus: PropTypes.string,
    lastError: PropTypes.string,
  }),
  disabledReason: PropTypes.string,
  onSend: PropTypes.func.isRequired,
  onHistory: PropTypes.func.isRequired,
  canSend: PropTypes.bool,
};

// WhatsApp delivery status of a reminder; the failure reason on hover
export function ReminderStatusTag({ status, error }) {
  if (!status) return null;
  return (
    <Tooltip title={error}>
      <Tag className='m-0' color={MESSAGE_STATUS_COLORS[status]}>{status}</Tag>
    </Tooltip>
  );
}

ReminderStatusTag.propTypes = { status: PropTypes.string, error: PropTypes.string };

// "Last Reminder" column cell: when (today highlighted), by whom, and its delivery status
export function LastReminderCell({ reminder }) {
  if (!reminder?.lastSentAt) return <span className='text-gray-400'>—</span>;
  const when = reminder.sentToday
    ? `Today, ${dayjs(reminder.lastSentAt).format('hh:mm A')}`
    : formatSentAt(reminder.lastSentAt);
  return (
    <div className='leading-tight'>
      <div className='flex items-center gap-1 flex-wrap'>
        <span className={reminder.sentToday ? 'font-medium' : ''}>{when}</span>
        <ReminderStatusTag status={reminder.lastStatus} error={reminder.lastError} />
      </div>
      {reminder.lastSentBy && <div className='text-xs text-gray-500'>by {reminder.lastSentBy}</div>}
    </div>
  );
}

LastReminderCell.propTypes = { reminder: FeeReminderAction.propTypes.reminder };

export default FeeReminderAction;
