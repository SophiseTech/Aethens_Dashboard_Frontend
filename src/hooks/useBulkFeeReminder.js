import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import feeStore from '@stores/FeeStore';
import centerStore from '@stores/CentersStore';
import useAlert from '@hooks/useAlert';

// Row status in the bulk send list
export const BULK_ROW_STATUS = {
  ready: { label: 'Will send', color: 'green' },
  remindedToday: { label: 'Reminded today', color: 'orange' },
  blocked: { label: "Can't send", color: 'red' },
  removed: { label: 'Removed', color: 'default' },
};

// Drives the bulk fee reminder dialog for one month: loads the server's send list
// (who is due, who was reminded today, who can't be sent and why), lets the user remove
// / restore students and choose "include all" (resend to those reminded today), and
// queues the send. Only the students the user ends up with are sent to — the server
// re-checks each one. Mounted only while the dialog is open.
function useBulkFeeReminder(monthKey) {
  const previewBulkFeeReminder = useStore(feeStore, (state) => state.previewBulkFeeReminder);
  const sendBulkFeeReminder = useStore(feeStore, (state) => state.sendBulkFeeReminder);
  const { selectedCenter } = useStore(centerStore);
  const alert = useAlert();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [removed, setRemoved] = useState(() => new Set());
  const [includeAll, setIncludeAll] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    previewBulkFeeReminder({ center_id: selectedCenter, month: monthKey })
      .then((data) => { if (!cancelled) setPreview(data); })
      .catch((error) => { if (!cancelled) setLoadError(error.message || 'Could not load the send list'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [previewBulkFeeReminder, selectedCenter, monthKey]);

  const rows = useMemo(() => (preview?.recipients || []).map((row) => {
    const id = String(row.studentId);
    let status = 'ready';
    if (removed.has(id)) status = 'removed';
    else if (row.problems?.length) status = 'blocked';
    else if (row.reminder?.sentToday && !includeAll) status = 'remindedToday';
    return { ...row, key: id, status };
  }), [preview, removed, includeAll]);

  const summary = useMemo(() => {
    const counts = { ready: 0, remindedToday: 0, blocked: 0, removed: 0 };
    let amount = 0;
    for (const row of rows) {
      counts[row.status] += 1;
      if (row.status === 'ready') amount += row.amount || 0;
    }
    return { ...counts, amount };
  }, [rows]);

  const toggleRemoved = useCallback((studentId) => {
    setRemoved((prev) => {
      const next = new Set(prev);
      const id = String(studentId);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const templateProblem = preview?.templateProblem || null;
  const canSend = !loading && !templateProblem && summary.ready > 0;

  // Resolves true when queued (the caller closes the dialog)
  const send = useCallback(async () => {
    const studentIds = rows.filter((row) => row.status === 'ready').map((row) => row.studentId);
    if (!studentIds.length) return false;
    setSending(true);
    try {
      const result = await sendBulkFeeReminder({ center_id: selectedCenter, month: monthKey, includeAll, studentIds });
      const notSent = (result?.skipped?.remindedToday || 0) + (result?.skipped?.notSendable || 0);
      alert.success(`${result?.queued || 0} reminder(s) queued — they go out over the next few minutes${notSent ? ` (${notSent} skipped)` : ''}`);
      return true;
    } catch (error) {
      alert.error(error.message || 'Failed to send reminders');
      return false;
    } finally {
      setSending(false);
    }
  }, [rows, sendBulkFeeReminder, selectedCenter, monthKey, includeAll, alert]);

  return {
    rows,
    summary,
    loading,
    loadError,
    templateProblem,
    includeAll,
    setIncludeAll,
    toggleRemoved,
    canSend,
    sending,
    send,
  };
}

export default useBulkFeeReminder;
