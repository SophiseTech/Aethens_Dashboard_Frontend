import { create } from 'zustand';
import { FeeService } from '@services/Fee';

// Incremented per KPI request so a slow response for a previously selected center
// can't overwrite the KPIs of the center selected after it.
let kpisRequestId = 0;

const feeStore = create((set) => ({
  feeDetails: null,
  kpis: null,
  kpisLoading: false,
  loading: false,
  error: null,
  getFeeKpis: async (filters = {}) => {
    const requestId = ++kpisRequestId;
    set({ kpisLoading: true, error: null });
    try {
      const response = await FeeService.getFeeKpis(filters);
      if (requestId !== kpisRequestId) return;
      set({ kpis: response.data, kpisLoading: false });
      return response.data;
    } catch (error) {
      if (requestId !== kpisRequestId) return;
      set({ error: error.message, kpisLoading: false });
      throw error;
    }
  },
  sendFeeReminder: async (payload) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.sendFeeReminder(payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  // Variables the reminder would be sent with ({ variables, missing }). Doesn't touch
  // the shared loading flag — it runs on every keystroke in the reminder dialog.
  previewFeeReminder: async (payload) => {
    const response = await FeeService.previewFeeReminder(payload);
    return response.data;
  },
  getFeeDetailsByStudent: async (studentId) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.getFeeDetailsByStudent(studentId);
      set({ feeDetails: response.data, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },
  markAsPaid: async (billId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      await FeeService.markAsPaid(billId, payload);
      set({ loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  // Fee plan actions. Failures aren't stored in `error` (that replaces the whole fee
  // tracker) — the caller shows a toast instead.
  collectPayment: async (feeAccountId, payload) => {
    set({ loading: true });
    try {
      const response = await FeeService.collectPayment(feeAccountId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  updateFeePlan: async (feeAccountId, payload) => {
    set({ loading: true });
    try {
      const response = await FeeService.updateFeePlan(feeAccountId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  reverseCollection: async (billId, payload = {}) => {
    set({ loading: true });
    try {
      const response = await FeeService.reverseCollection(billId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },
  markPartialPayment: async (feeAccountId, payload) => {
    set({ loading: true, error: null });
    try {
      await FeeService.markPartialPayment(feeAccountId, payload);
      set({ loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  generatePartialBalanceBill: async (feeAccountId) => {
    set({ loading: true, error: null });
    try {
      await FeeService.generatePartialBalanceBill(feeAccountId);
      set({ loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  generateInstallmentBill: async (feeAccountId, installmentId) => {
    set({ loading: true, error: null });
    try {
      await FeeService.generateInstallmentBill(feeAccountId, installmentId);
      set({ loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  markInstallmentAsPaid: async (feeAccountId, installmentId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      await FeeService.markInstallmentAsPaid(feeAccountId, installmentId, payload);
      set({ loading: false });
    } catch (error) {
      // Not stored in `error` — that replaces the whole fee tracker; the caller shows a toast instead.
      set({ loading: false });
      throw error;
    }
  },
  recreateInstallments: async (studentId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.recreateInstallments(studentId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  addAdditionalFee: async (feeAccountId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.addAdditionalFee(feeAccountId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  updateInstallment: async (feeAccountId, installmentId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.updateInstallment(feeAccountId, installmentId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  addInstallment: async (feeAccountId, payload = {}) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.addInstallment(feeAccountId, payload);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
  deleteInstallment: async (feeAccountId, installmentId) => {
    set({ loading: true, error: null });
    try {
      const response = await FeeService.deleteInstallment(feeAccountId, installmentId);
      set({ loading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
}));

export default feeStore;
