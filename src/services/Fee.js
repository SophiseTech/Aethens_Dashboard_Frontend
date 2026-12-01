import { get, put, post, del } from "@utils/Requests";

export const FeeService = {
  getFeeDetailsByStudent: (studentId) => {
    return get(`/fees/student/${studentId}`);
  },
  // Moved from BillsRoute to FeeRoute
  markAsPaid: (billId, payload = {}) => {
    return put(`/fees/bill/${billId}/mark-as-paid`, payload);
  },
  markPartialPayment: (feeAccountId, payload) => {
    return post(`/fees/${feeAccountId}/mark-payment`, payload);
  },
  // Fee plan flow: collect money against a due (creates a paid bill)
  collectPayment: (feeAccountId, payload) => {
    return post(`/fees/${feeAccountId}/collect`, payload);
  },
  // Rewrite the plan (type / fee / installments) while nothing has been collected
  updateFeePlan: (feeAccountId, payload) => {
    return put(`/fees/${feeAccountId}/plan`, payload);
  },
  // Void a course fee bill: reverses a collection, or cancels an unpaid due invoice
  reverseCollection: (billId, payload = {}) => {
    return post(`/fees/bill/${billId}/reverse`, payload);
  },
  getUnpaidReport: (filters = {}) => {
    return post(`/fees/unpaid-report`, { filters });
  },
  getFeeKpis: (filters = {}) => {
    return post(`/fees/kpis`, { filters });
  },
  sendFeeReminder: (payload) => {
    return post(`/fees/reminder`, payload);
  },
  previewFeeReminder: (payload) => {
    return post(`/fees/reminder/preview`, payload);
  },
  // Due This Month list for any month — filters: { query: { center_id, month: 'YYYY-MM' } }
  getMonthDues: (filters = {}) => {
    return post(`/fees/kpis/month-dues`, { filters });
  },
  // payload: { center_id, month }
  previewBulkFeeReminder: (payload) => {
    return post(`/fees/reminder/bulk/preview`, payload);
  },
  // payload: { center_id, month, includeAll, studentIds } — studentIds: the reviewed send list
  sendBulkFeeReminder: (payload) => {
    return post(`/fees/reminder/bulk`, payload);
  },
  getFeeReminderHistory: (studentId) => {
    return get(`/fees/reminder/history/${studentId}`);
  },
  generatePartialBalanceBill: (feeAccountId) => {
    return post(`/fees/${feeAccountId}/generate-partial-bill`);
  },
  // New: generate a bill for a specific installment
  generateInstallmentBill: (feeAccountId, installmentId) => {
    return post(`/fees/${feeAccountId}/installment/${installmentId}/generate-bill`);
  },
  // New: mark an installment as paid without generating a bill
  markInstallmentAsPaid: (feeAccountId, installmentId, payload = {}) => {
    return post(`/fees/${feeAccountId}/installment/${installmentId}/mark-paid`, payload);
  },
  // New: Recreate installments for a student
  recreateInstallments: (studentId, payload = {}) => {
    return post(`/fees/student/${studentId}/recreate-installments`, payload);
  },
  addAdditionalFee: (feeAccountId, payload = {}) => {
    return post(`/fees/account/${feeAccountId}/additional-fee`, payload);
  },
  updateInstallment: (feeAccountId, installmentId, payload = {}) => {
    return put(`/fees/${feeAccountId}/installment/${installmentId}`, payload);
  },
  addInstallment: (feeAccountId, payload = {}) => {
    return post(`/fees/${feeAccountId}/installment`, payload);
  },
  deleteInstallment: (feeAccountId, installmentId) => {
    return del(`/fees/${feeAccountId}/installment/${installmentId}`);
  },
};
