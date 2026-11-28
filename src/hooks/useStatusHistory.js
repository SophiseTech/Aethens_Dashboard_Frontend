import { useEffect, useState } from 'react';
import studentStore from '@stores/StudentStore';

// A student's deactivation/activation history (newest first) for the user drawer. Loads when
// enabled (drawer open) and again whenever refreshKey or the student's status changes, so a
// deactivation done from the drawer shows up without reopening it.
function useStatusHistory(userId, { enabled = true, refreshKey = 0, status } = {}) {
  const getStatusHistory = studentStore((state) => state.getStatusHistory);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !userId) return undefined;
    let cancelled = false;
    setLoading(true);
    getStatusHistory(userId)
      .then((data) => { if (!cancelled) setHistory(data || []); })
      .catch(() => { if (!cancelled) setHistory([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, enabled, refreshKey, status, getStatusHistory]);

  return { history, loading };
}

export default useStatusHistory;
