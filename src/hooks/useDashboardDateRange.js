import { useState } from 'react';
import dayjs from 'dayjs';
import { getMonthRange, toISTDateString } from '@utils/helper';

// Date range for dashboard range pickers: starts on the current month, and clearing
// the picker resets it to the current month.
function useDashboardDateRange() {
  const [dateRange, setDateRange] = useState(getMonthRange(new Date()));

  const pickerValue = [
    dateRange?.firstDay ? dayjs(dateRange.firstDay) : null,
    dateRange?.lastDay ? dayjs(dateRange.lastDay) : null,
  ];

  const handleDateChange = (dates) => {
    if (dates) {
      const [start, end] = dates;
      setDateRange({
        firstDay: toISTDateString(start),
        lastDay: toISTDateString(end),
      });
    } else {
      setDateRange(getMonthRange(new Date()));
    }
  };

  return { dateRange, pickerValue, handleDateChange };
}

export default useDashboardDateRange;
