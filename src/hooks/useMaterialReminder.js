import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import billStore from '@stores/BillStore';
import centerStore from '@stores/CentersStore';
import useAlert from '@hooks/useAlert';

// Row status in the materials reminder table
export const MATERIAL_ROW_STATUS = {
  ready: { label: 'Will send', color: 'green' },
  remindedToday: { label: 'Reminded today', color: 'orange' },
  blocked: { label: "Can't send", color: 'red' },
};

// Drives the materials reminder dialog: loads the students with unpaid material bills (and
// whether each can be reminded), lets the manager uncheck rows, and queues the send. Rows
// start checked; only checked, sendable rows are sent — the server re-checks each one.
// Mounted only while the dialog is open.
function useMaterialReminder() {
  const previewMaterialReminder = useStore(billStore, (state) => state.previewMaterialReminder);
  const sendMaterialReminder = useStore(billStore, (state) => state.sendMaterialReminder);
  const { selectedCenter } = useStore(centerStore);
  const alert = useAlert();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  // Ids the manager unchecked. Kept as "unchecked" so the default is every sendable row checked.
  const [unchecked, setUnchecked] = useState(() => new Set());
  const [includeAll, setIncludeAll] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    previewMaterialReminder({ center_id: selectedCenter })
      .then((data) => { if (!cancelled) setPreview(data); })
      .catch((error) => { if (!cancelled) setLoadError(error.message || 'Could not load the send list'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [previewMaterialReminder, selectedCenter]);

  const rows = useMemo(() => (preview?.recipients || []).map((row) => {
    const key = String(row.studentId);
    let status = 'ready';
    if (row.problems?.length) status = 'blocked';
    else if (row.reminder?.sentToday && !includeAll) status = 'remindedToday';
    const checked = status === 'ready' && !unchecked.has(key);
    return { ...row, key, status, checked };
  }), [preview, unchecked, includeAll]);

  const summary = useMemo(() => {
    const counts = { checked: 0, remindedToday: 0, blocked: 0, amount: 0 };
    for (const row of rows) {
      if (row.checked) {
        counts.checked += 1;
        counts.amount += row.amount || 0;
      }
      if (row.status === 'remindedToday') counts.remindedToday += 1;
      if (row.status === 'blocked') counts.blocked += 1;
    }
    return counts;
  }, [rows]);

  // Table checkbox change: `keys` are the checked row keys after the change
  const setCheckedKeys = useCallback((keys) => {
    const keep = new Set(keys.map(String));
    setUnchecked(new Set(rows.filter((row) => row.status === 'ready' && !keep.has(row.key)).map((row) => row.key)));
  }, [rows]);

  const templateProblem = preview?.templateProblem || null;
  const canSend = !loading && !sending && !templateProblem && summary.checked > 0;

  // Resolves true when queued (the caller closes the dialog)
  const send = useCallback(async () => {
    const studentIds = rows.filter((row) => row.checked).map((row) => row.studentId);
    if (!studentIds.length) return false;
    setSending(true);
    try {
      const result = await sendMaterialReminder({ center_id: selectedCenter, includeAll, studentIds });
      alert.success(`${result?.queued || 0} reminder(s) queued — they go out over the next few minutes`);
      return true;
    } catch (error) {
      alert.error(error.message || 'Failed to send reminders');
      return false;
    } finally {
      setSending(false);
    }
  }, [rows, sendMaterialReminder, selectedCenter, includeAll, alert]);

  return {
    rows,
    summary,
    loading,
    loadError,
    templateProblem,
    includeAll,
    setIncludeAll,
    setCheckedKeys,
    canSend,
    sending,
    send,
  };
}

export default useMaterialReminder;
