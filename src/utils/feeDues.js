// Fee-plan due amounts — mirrors server/lib/fees/dues.js. A due's full amount is
// amount + regFeeAmount; paidAmount is what has been collected on it. A "paid" status
// always means fully collected (older dues have no paidAmount).
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const SETTLE_TOLERANCE = 0.5;

export const dueTotal = (due) => round2((due?.amount || 0) + (due?.regFeeAmount || 0));

export const duePaid = (due) => {
  if (!due) return 0;
  if (due.status === 'paid') return dueTotal(due);
  return Math.min(dueTotal(due), round2(due.paidAmount || 0));
};

export const dueRemaining = (due) => round2(Math.max(0, dueTotal(due) - duePaid(due)));

export const isDueSettled = (due) => dueRemaining(due) <= SETTLE_TOLERANCE;

// Status shown for a due: Paid / Part paid / Invoiced / Due
export const dueStatusTag = (due) => {
  if (isDueSettled(due)) return { label: 'Paid', color: 'green' };
  if (duePaid(due) > 0) return { label: 'Part paid', color: 'gold' };
  if (due?.status === 'billed') return { label: 'Invoiced', color: 'orange' };
  return { label: 'Due', color: 'blue' };
};
