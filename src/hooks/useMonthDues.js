import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';
import dayjs from 'dayjs';
import feeStore from '@stores/FeeStore';
import centerStore from '@stores/CentersStore';
import useAlert from '@hooks/useAlert';
import { exportRowsToXlsx } from '@utils/exportXlsx';
import { feeTypeLabel } from '@utils/feeDues';
import logger from '@utils/logger';

const MONTH_KEY_FORMAT = 'YYYY-MM';
const currentMonth = () => dayjs().startOf('month');

// The Fee KPI "Due" list for a selected month: month selector state, fetching (per
// month + center) and the Excel export. Server pins center-bound roles to their own
// center, so sending the selector value is safe for every role.
function useMonthDues() {
  const getMonthDues = useStore(feeStore, (state) => state.getMonthDues);
  const dues = useStore(feeStore, (state) => state.monthDues);
  const loading = useStore(feeStore, (state) => state.monthDuesLoading);
  const { selectedCenter } = useStore(centerStore);
  const alert = useAlert();
  const [month, setMonthState] = useState(currentMonth);
  const monthKey = month.format(MONTH_KEY_FORMAT);

  // Also re-run by the Refresh button, to pick up reminder delivery statuses as queued
  // bulk messages go out (queued → sent → delivered / read, or failed)
  const refresh = useCallback(() => {
    getMonthDues({ query: { center_id: selectedCenter, month: monthKey } }).catch((error) => {
      logger.error('Error fetching month dues:', error);
    });
  }, [getMonthDues, selectedCenter, monthKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Clearing the picker goes back to the current month
  const setMonth = useCallback((value) => setMonthState(value ? value.startOf('month') : currentMonth()), []);

  const exportDues = useCallback(() => {
    const students = dues?.month === monthKey ? dues.students || [] : [];
    if (!students.length) {
      alert.warning('Nothing to export for this month');
      return;
    }
    const rows = students.map((row) => ({
      Student: row.studentName,
      Type: feeTypeLabel(row.type),
      'Due Month': dayjs(row.dueMonth).format('MMM YYYY'),
      'Carried Over': row.carriedOver ? 'Yes' : '',
      Amount: Math.round((row.amount || 0) * 100) / 100,
      'Last Reminder': row.reminder?.lastSentAt ? dayjs(row.reminder.lastSentAt).format('DD-MM-YYYY hh:mm A') : '',
      'Reminded By': row.reminder?.lastSentBy || '',
      'Reminder Status': row.reminder?.lastStatus || '',
      'Reminders Sent': row.reminder?.count || 0,
    }));
    exportRowsToXlsx({ rows, sheetName: `Due ${month.format('MMM YYYY')}`, fileName: `Fee_Due_${monthKey}` });
  }, [dues, monthKey, month, alert]);

  return {
    month,
    monthKey,
    setMonth,
    // Ignore a response still showing the previous month while the new one loads
    dues: dues?.month === monthKey ? dues : null,
    loading,
    refresh,
    exportDues,
  };
}

export default useMonthDues;
