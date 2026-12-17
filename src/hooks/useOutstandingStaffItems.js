import { useEffect, useMemo, useState } from 'react';
import useReports from '@hooks/useReports';

// Groups the flat outstanding-items rows by staff member for the "By staff" view.
const groupByStaff = (items) => {
  const groups = new Map();
  for (const row of items) {
    const key = String(row.staffId);
    if (!groups.has(key)) {
      groups.set(key, {
        _id: key,
        staffName: row.staffName,
        staffRole: row.staffRole,
        centreName: row.centreName,
        staffStatus: row.staffStatus,
        items: [],
      });
    }
    groups.get(key).items.push(row);
  }
  return [...groups.values()].map((g) => ({ ...g, count: g.items.length }));
};

// Feature logic for the Staff Item reports page: load, filter, group.
function useOutstandingStaffItems() {
  const {
    outstandingItems,
    outstandingItemsTotal,
    outstandingItemsLoading,
    outstandingItemsDownloading,
    outstandingItemTypes,
    loadOutstandingItemTypes,
    outstandingItemsFilters,
    setOutstandingItemsFilters,
    getOutstandingItemsReport,
    downloadOutstandingItemsReport,
  } = useReports();

  const [view, setView] = useState('list');

  useEffect(() => {
    getOutstandingItemsReport();
    loadOutstandingItemTypes();
  }, []);

  // Store update first, then refetch with the new values.
  const applyFilters = (patch) => {
    setOutstandingItemsFilters(patch);
    getOutstandingItemsReport();
  };

  const groups = useMemo(() => groupByStaff(outstandingItems), [outstandingItems]);

  return {
    items: outstandingItems,
    groups,
    total: outstandingItemsTotal,
    loading: outstandingItemsLoading,
    downloading: outstandingItemsDownloading,
    itemTypes: outstandingItemTypes,
    filters: outstandingItemsFilters,
    applyFilters,
    view,
    setView,
    download: downloadOutstandingItemsReport,
  };
}

export default useOutstandingStaffItems;
