import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import feeStore from '@stores/FeeStore';
import logger from '@utils/logger';

// Fee reminders sent to one student (newest first): when, by whom, single/bulk, due
// month, amount and WhatsApp delivery status. Loaded when the history dialog opens.
function useFeeReminderHistory(studentId) {
  const getFeeReminderHistory = useStore(feeStore, (state) => state.getFeeReminderHistory);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!studentId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getFeeReminderHistory(studentId)
      .then((data) => { if (!cancelled) setHistory(data || []); })
      .catch((err) => {
        logger.error('Error fetching fee reminder history:', err);
        if (!cancelled) setError(err.message || 'Could not load reminder history');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [getFeeReminderHistory, studentId]);

  return { history, loading, error };
}

export default useFeeReminderHistory;
