import { useMemo, useState } from 'react';
import { useStore } from 'zustand';
import dayjs from 'dayjs';
import { message } from 'antd';
import feeStore from '@stores/FeeStore';
import { BILL_STATUS } from '@utils/constants';
import { toISTStartOfDayISO } from '@utils/helper';
import { dueRemaining, isDueSettled } from '@utils/feeDues';

const sortByDueDate = (dues) => [...(dues || [])].sort((a, b) => new Date(a.month) - new Date(b.month));

// Fee plan actions on the student's Fees tab: collect a payment against a due, edit the
// plan while nothing is collected, and reverse a collection (or cancel an invoice).
// Registration creates only the plan; every collection creates its own paid invoice.
function useFeePlan({ feeDetails, student, onChanged }) {
  const collectPayment = useStore(feeStore, (state) => state.collectPayment);
  const updateFeePlan = useStore(feeStore, (state) => state.updateFeePlan);
  const reverseCollection = useStore(feeStore, (state) => state.reverseCollection);
  const generateInstallmentBill = useStore(feeStore, (state) => state.generateInstallmentBill);

  const [collectTarget, setCollectTarget] = useState(null);
  const [planEditorOpen, setPlanEditorOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const feeAccount = feeDetails?.feeAccount || null;
  const planLocked = Boolean(feeDetails?.summary?.planLocked);
  // Single/partial plans hold their fee as one due (planVersion 2)
  const isOneTimePlan = Boolean(feeAccount && !feeAccount.isInstallment && ['single', 'partial'].includes(feeAccount.type));
  const isPartialPlan = feeAccount?.type === 'partial';

  const dues = useMemo(() => sortByDueDate(feeAccount?.installments), [feeAccount]);

  // Course bills (newest first) and the ones linked to each due
  const courseBills = useMemo(
    () => (feeDetails?.bills || []).filter((bill) => bill.subject === 'course'),
    [feeDetails]
  );
  const billsByDue = useMemo(() => {
    const map = new Map();
    for (const bill of courseBills) {
      if (!bill.installmentId) continue;
      const key = String(bill.installmentId);
      map.set(key, [...(map.get(key) || []), bill]);
    }
    return map;
  }, [courseBills]);

  const openInvoiceFor = (due) =>
    (billsByDue.get(String(due._id)) || []).find((bill) => bill.status === BILL_STATUS.UNPAID) || null;

  const run = async (action, successText) => {
    setSubmitting(true);
    try {
      const result = await action();
      message.success(successText);
      onChanged?.();
      return result;
    } catch (error) {
      message.error(error?.message || 'Something went wrong');
      throw error;
    } finally {
      setSubmitting(false);
    }
  };

  const openCollect = (due) => setCollectTarget(due);
  const closeCollect = () => setCollectTarget(null);

  const submitCollect = async (values) => {
    if (!feeAccount || !collectTarget) return;
    const walletDeduction = values.useWallet
      ? Math.min(Number(student?.wallet?.balance) || 0, Number(values.amount) || 0)
      : 0;
    await run(() => collectPayment(feeAccount._id, {
      installmentId: collectTarget._id,
      amount: values.amount,
      payment_method: values.payment_method,
      payment_date: values.payment_date ? toISTStartOfDayISO(values.payment_date) : undefined,
      transaction_id: values.transaction_id,
      useWallet: walletDeduction > 0,
      walletDeduction,
    }), 'Payment collected — invoice created');
    closeCollect();
  };

  const sendInvoice = (due) =>
    run(() => generateInstallmentBill(feeAccount._id, due._id), 'Invoice created').catch(() => {});

  const reverseBill = (bill, reason) =>
    run(
      () => reverseCollection(bill._id, { reason }),
      bill.status === BILL_STATUS.PAID ? 'Collection reversed — invoice voided' : 'Invoice cancelled'
    ).catch(() => {});

  const planInitialValues = useMemo(() => {
    if (!feeAccount) return {};
    const regFeeExTax = Number(feeDetails?.summary?.courseRegFee) || 0;
    return {
      type: feeAccount.type,
      total_course_fee: feeAccount.total_course_fee,
      reg_fee: Math.max(0, Math.round(regFeeExTax * 100) / 100),
      numberOfInstallments: feeAccount.numberOfInstallments,
      start_date: dues[0]?.month ? dayjs(dues[0].month) : dayjs(),
      discountAmount: 0,
    };
  }, [feeAccount, feeDetails, dues]);

  const openPlanEditor = () => setPlanEditorOpen(true);
  const closePlanEditor = () => setPlanEditorOpen(false);

  const submitPlan = async (values) => {
    if (!feeAccount) return;
    await run(() => updateFeePlan(feeAccount._id, {
      type: values.type,
      total_course_fee: values.total_course_fee,
      reg_fee: values.reg_fee,
      discountAmount: values.discountAmount,
      numberOfInstallments: values.numberOfInstallments,
      start_date: values.start_date ? dayjs(values.start_date).toDate() : undefined,
    }), 'Fee plan updated');
    closePlanEditor();
  };

  return {
    feeAccount,
    dues,
    courseBills,
    billsByDue,
    planLocked,
    isOneTimePlan,
    isPartialPlan,
    submitting,
    openInvoiceFor,
    // collect
    collectTarget,
    collectRemaining: collectTarget ? dueRemaining(collectTarget) : 0,
    canCollect: (due) => !isDueSettled(due),
    openCollect,
    closeCollect,
    submitCollect,
    // invoice / reverse
    sendInvoice,
    reverseBill,
    // plan editor
    planEditorOpen,
    planInitialValues,
    openPlanEditor,
    closePlanEditor,
    submitPlan,
  };
}

export default useFeePlan;
