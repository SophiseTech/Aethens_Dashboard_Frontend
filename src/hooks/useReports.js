import { useStore } from 'zustand';
import reportStore from '@stores/ReportStore';

function useReports() {
  const {
    selectedMonth,
    loading,
    setSelectedMonth,
    downloadFinancialAuditReport,
    deactivatedStudents,
    deactivatedStudentsTotal,
    deactivatedStudentsLoading,
    deactivatedStudentsDownloading,
    deactivatedDateRange,
    setDeactivatedDateRange,
    getDeactivatedStudentsReport,
    downloadDeactivatedStudentsReport,
    gstStudents,
    gstStudentsTotal,
    gstStudentsLoading,
    getGstStudentsReport,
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
  } = useStore(reportStore);

  return {
    selectedMonth,
    loading,
    setSelectedMonth,
    downloadFinancialAuditReport,
    deactivatedStudents,
    deactivatedStudentsTotal,
    deactivatedStudentsLoading,
    deactivatedStudentsDownloading,
    deactivatedDateRange,
    setDeactivatedDateRange,
    getDeactivatedStudentsReport,
    downloadDeactivatedStudentsReport,
    gstStudents,
    gstStudentsTotal,
    gstStudentsLoading,
    getGstStudentsReport,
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
  };
}

export default useReports;
