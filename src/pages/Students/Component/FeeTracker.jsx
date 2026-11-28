import React, { useEffect, useState, useMemo, lazy, Suspense } from 'react';
import dayjs from 'dayjs';
import { Modal, Table, Spin, Alert, Row, Col, Statistic, Tag, Button, InputNumber, Form, DatePicker, Select, Card, Checkbox, Space, Divider, Flex, Popconfirm, Tooltip, message } from 'antd';
import { WalletOutlined, DollarOutlined, CheckCircleOutlined, FileDoneOutlined, CheckSquareOutlined, PrinterOutlined, ReloadOutlined, SettingOutlined, EditOutlined, RollbackOutlined } from '@ant-design/icons';
import { useStore } from 'zustand';
import feeStore from '@stores/FeeStore';
import { formatDate, toISTStartOfDayISO } from '@utils/helper';
import { BILL_STATUS, BILL_STATUS_TAGS } from '@utils/constants';
import CustomInput from '@components/form/CustomInput';
import TransactionIdInput from '@components/form/TransactionIdInput';
import { paymentMethods } from '@utils/constants';
import permissions from '@utils/permissions';
import userStore from '@stores/UserStore';
import InstallmentManager from './InstallmentManager';
import FeeCollectModal from './FeeCollectModal';
import FeePlanEditModal from './FeePlanEditModal';
import useFeePlan from '@hooks/useFeePlan';
import { duePaid, dueRemaining, dueStatusTag, dueTotal } from '@utils/feeDues';

// Lazy: pulls in @react-pdf (~1.3 MB) only when an invoice is opened
const InvoicePdfPreview = lazy(() => import('@pages/Students/Component/InvoicePdfPreview'));

// Installments display in due-date order (earliest first), regardless of storage order
const sortByDueDate = (installments) =>
  [...(installments || [])].sort((a, b) => new Date(a.month) - new Date(b.month));

const BillStatusTag = ({ status }) => {
  const tag = BILL_STATUS_TAGS[status] || BILL_STATUS_TAGS[BILL_STATUS.UNPAID];
  return <Tag color={tag.color}>{tag.label}</Tag>;
};

const FeeTracker = ({ student, visible, onCancel }) => {
  const {
    feeDetails,
    loading,
    error,
    getFeeDetailsByStudent,
    markAsPaid,
    generateInstallmentBill,
    markInstallmentAsPaid,
    recreateInstallments,
    addAdditionalFee,
  } = useStore(feeStore);

  const { user } = useStore(userStore);
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [form] = Form.useForm();
  const [useWallet, setUseWallet] = useState(false);
  const [viewBill, setViewBill] = useState(null);
  const [additionalFeeModal, setAdditionalFeeModal] = useState(false);
  const [installmentManagerOpen, setInstallmentManagerOpen] = useState(false);
  const [additionalFeeForm] = Form.useForm();
  const [createAccountModalOpen, setCreateAccountModalOpen] = useState(false);
  const [createAccountForm] = Form.useForm();
  const additionalAmount = Form.useWatch('amount', additionalFeeForm);
  const [useWalletForAdditional, setUseWalletForAdditional] = useState(false);
  const additionalTaxRate = Form.useWatch('taxRate', additionalFeeForm) ?? 18;
  const paidAmount = Form.useWatch('paidAmount', form);
  const isPartialPayment = feeDetails?.feeAccount?.type === 'partial';
  const isInstallment = feeDetails?.feeAccount?.isInstallment;
  const hasFeeAccount = feeDetails?.feeAccount;
  const [showAllInstallments, setShowAllInstallments] = useState(false);
  const canEditFees = permissions.fee_tracker.edit.includes(user?.role);
  // Admin only: rewrite the fee plan, reverse a collection / cancel a fee invoice
  const canEditPlan = permissions.fee_tracker.edit_plan?.includes(user?.role);
  const canReverseBills = permissions.fee_tracker.reverse_bill?.includes(user?.role);
  const feePlan = useFeePlan({
    feeDetails,
    student,
    onChanged: () => student?._id && getFeeDetailsByStudent(student._id),
  });

  // Separate installments into current/past months and upcoming months
  const installments = useMemo(() => {
    return sortByDueDate(feeDetails?.feeAccount?.installments);
  }, [feeDetails]);

  const { currentAndPastInstallments, upcomingInstallments } = useMemo(() => {
    const currentAndPast = [];
    const upcoming = [];
    const now = dayjs();

    installments.forEach((inst) => {
      // Compare month of installment to the current month/year
      if (dayjs(inst.month).isAfter(now, 'month')) {
        upcoming.push(inst);
      } else {
        currentAndPast.push(inst);
      }
    });

    return { currentAndPastInstallments: currentAndPast, upcomingInstallments: upcoming };
  }, [installments]);

  const displayedInstallments = useMemo(() => {
    return showAllInstallments ? installments : currentAndPastInstallments;
  }, [showAllInstallments, installments, currentAndPastInstallments]);

  const walletBalance = useMemo(() => {
    return student?.wallet?.balance || 0;
  }, [student?.wallet?.balance]);

  const excessPayment = useMemo(() => {
    return Math.max(0, paidAmount - (selectedBill?.total || 0));
  }, [paidAmount, selectedBill?.total]);

  const walletDeduction = useMemo(() => {
    return useWallet && walletBalance > 0 ? Math.min(walletBalance, selectedBill?.total || 0) : 0;
  }, [useWallet, walletBalance, selectedBill?.total]);

  const additionalWalletDeduction = useMemo(() => {
    return useWalletForAdditional && walletBalance > 0 ? Math.min(walletBalance, additionalAmount || 0) : 0;
  }, [useWalletForAdditional, walletBalance, additionalAmount]);

  const additionalExcessPayment = useMemo(() => {
    return Math.max(0, (additionalAmount || 0) - additionalAmount); // This is always 0 unless we allow overpaying additional fees
    // Actually, let's keep it simple: no overpayment for additional fees via UI for now.
    return 0;
  }, [additionalAmount]);

  useEffect(() => {
    if (student?._id) {
      getFeeDetailsByStudent(student._id);
    }
    setShowAllInstallments(false);
  }, [student, getFeeDetailsByStudent, visible]);

  const refreshFeeDetails = () => {
    if (student?._id) getFeeDetailsByStudent(student._id);
  };

  const handleMarkAsPaid = async (bill) => {
    setSelectedBill(bill);
    setUseWallet(false);
    form.resetFields();
    setPaymentModal(true);
    form.setFieldValue('paidAmount', bill.total);
  };

  const handlePaymentSubmit = async () => {
    try {
      const values = await form.validateFields();
      // Pays an issued invoice in full. Part payments on a partial plan go through
      // Collect Payment instead (one invoice per payment).
      const payload = {
        payment_method: values.payment_method,
        payment_date: values.payment_date ? toISTStartOfDayISO(values.payment_date) : undefined,
        transaction_id: values.transaction_id,
        useWallet,
        walletDeduction,
        excessPayment,
        newWalletBalance: walletBalance + excessPayment - walletDeduction,
        walletId: student?.wallet?._id || null,
      };
      await markAsPaid(selectedBill._id, payload);
      setPaymentModal(false);
      refreshFeeDetails();
      form.resetFields();
      setSelectedBill(null);
      setUseWallet(false);
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  // Build map of installments to bills, ensuring 1-to-1 mapping
  const installmentBillMap = useMemo(() => {
    const map = new Map();
    if (!feeDetails?.bills || !feeDetails?.feeAccount?.installments) return map;

    // Use a cloned array so we can remove matched bills and prevent duplicate mappings.
    // Voided and migration-closed bills no longer count as an installment's invoice.
    const availableBills = feeDetails.bills.filter(
      (bill) => ![BILL_STATUS.VOIDED, BILL_STATUS.MIGRATION_CLOSED].includes(bill.status)
    );

    feeDetails.feeAccount.installments.forEach((installment) => {
      const instDate = new Date(installment.month);

      // Find all bills matching the same year and month
      const eligibleIndices = availableBills
        .map((bill, index) => {
          const billDate = new Date(bill.generated_on);
          if (
            bill.installmentId === installment._id
          ) {
            return index;
          } else if (
            bill.installmentId == null &&
            billDate.getFullYear() === instDate.getFullYear() &&
            billDate.getMonth() === instDate.getMonth()
          ) {
            return index;
          }
          return -1;
        })
        .filter((i) => i !== -1);

      if (eligibleIndices.length > 0) {
        // First try to match by exact amount (to differentiate Registration vs Course Fee)
        let exactMatchIdx = eligibleIndices.find(
          (idx) => Math.abs(availableBills[idx].total - installment.amount) < 0.1
        );

        // If no exact amount match, try exact day match
        if (exactMatchIdx === undefined) {
          exactMatchIdx = eligibleIndices.find((idx) => {
            const billDate = new Date(availableBills[idx].generated_on);
            return billDate.getDate() === instDate.getDate();
          });
        }

        // If still no match, just take the first eligible bill
        if (exactMatchIdx === undefined) {
          exactMatchIdx = eligibleIndices[0];
        }

        map.set(installment._id, availableBills[exactMatchIdx]);

        // Remove the matched bill so it isn't assigned to another installment
        availableBills.splice(exactMatchIdx, 1);
      }
    });

    return map;
  }, [feeDetails]);

  // Find the bill corresponding to an installment.
  const getBillForInstallment = (installment) => {
    return installmentBillMap.get(installment._id) || null;
  };

  const handleGenerateInstallmentBill = async (installment) => {
    try {
      await generateInstallmentBill(feeDetails.feeAccount._id, installment._id);
      message.success('Bill generated successfully');
      refreshFeeDetails();
    } catch (err) {
      message.error(err?.message || 'Failed to generate bill');
    }
  };

  const handleMarkInstallmentAsPaid = async (installment) => {
    try {
      await markInstallmentAsPaid(feeDetails.feeAccount._id, installment._id, {});
      message.success('Installment marked as paid');
      refreshFeeDetails();
    } catch (err) {
      message.error(err?.message || 'Failed to mark installment as paid');
    }
  };

  const handleRecreateInstallments = async () => {
    try {
      await recreateInstallments(student._id);
      message.success('Installments recreated successfully');
      refreshFeeDetails();
    } catch (err) {
      message.error(err?.message || 'Failed to recreate installments');
    }
  };
  const handleCreateAccountSubmit = async () => {
    try {
      const values = await createAccountForm.validateFields();
      const payload = {
        startDate: values.startDate ? toISTStartOfDayISO(values.startDate) : undefined,
        totalInstallments: values.totalInstallments,
        registrationFee: values.registrationFee
      };
      await recreateInstallments(student._id, payload);
      message.success('Fee account created and installments generated successfully');
      setCreateAccountModalOpen(false);
      createAccountForm.resetFields();
      refreshFeeDetails();
    } catch (err) {
      message.error(err?.message || 'Failed to create fee account');
    }
  };
  const handleAdditionalFeeSubmit = async () => {
    try {
      const values = await additionalFeeForm.validateFields();
      const payload = {
        amount: values.amount,
        description: values.description,
        payment_method: values.payment_method,
        payment_date: values.payment_date ? toISTStartOfDayISO(values.payment_date) : undefined,
        transaction_id: values.transaction_id,
        useWallet: useWalletForAdditional,
        walletDeduction: additionalWalletDeduction,
        excessPayment: 0,
        walletId: student?.wallet?._id || null,
        taxRate: values.taxRate ?? 18,
      };
      await addAdditionalFee(feeDetails.feeAccount._id, payload);
      message.success('Additional fee added and bill generated successfully');
      setAdditionalFeeModal(false);
      additionalFeeForm.resetFields();
      setUseWalletForAdditional(false);
      refreshFeeDetails();
    } catch (error) {
      console.error('Error adding additional fee:', error);
      message.error(error?.message || 'Failed to add additional fee');
    }
  };

  // Void a course bill: a paid one is reversed (amount taken back off the plan), an unpaid
  // due invoice is cancelled. Bills are never deleted.
  const renderReverseButton = (bill) => {
    if (!canReverseBills || bill.subject !== 'course') return null;
    const isPaid = bill.status === BILL_STATUS.PAID;
    if (!isPaid && !(bill.status === BILL_STATUS.UNPAID && bill.installmentId)) return null;
    return (
      <Popconfirm
        title={isPaid ? 'Reverse this collection?' : 'Cancel this invoice?'}
        description={
          <div style={{ maxWidth: 280 }}>
            {isPaid
              ? `Invoice ${bill.center_initial || ''}${bill.invoiceNo} (₹${bill.total?.toFixed(2)}) will be voided and the amount added back to the balance. Collect again with the correct amount.`
              : `Invoice ${bill.center_initial || ''}${bill.invoiceNo} will be voided. The due stays open for collection.`}
          </div>
        }
        onConfirm={() => feePlan.reverseBill(bill)}
        okText={isPaid ? 'Reverse' : 'Cancel invoice'}
        cancelText="Keep"
        okButtonProps={{ danger: true }}
      >
        <Button size="small" danger icon={<RollbackOutlined />}>
          {isPaid ? 'Reverse' : 'Cancel'}
        </Button>
      </Popconfirm>
    );
  };

  // Admin only: mark a due paid without creating an invoice (any plan type). Settles what
  // is left on the due in full; it isn't a bill, so it doesn't show in "Collected" or Zoho.
  const renderMarkPaidNoBill = (due) => {
    if (!permissions.fee_tracker.mark_installment_paid?.includes(user?.role)) return null;
    const remaining = dueRemaining(due);
    return (
      <Popconfirm
        title="Mark as Paid (No Bill)"
        description={
          <div style={{ maxWidth: 280 }}>
            <p>⚠️ <strong>Warning:</strong> This marks ₹{remaining.toFixed(2)} as paid <strong>without generating a bill</strong>.</p>
            <p>No invoice is created, so it won&apos;t appear in Collected or Zoho. Proceed?</p>
          </div>
        }
        onConfirm={() => handleMarkInstallmentAsPaid(due)}
        okText="Yes, Mark Paid"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
      >
        <Button size="small" danger icon={<CheckCircleOutlined />}>
          Mark Paid
        </Button>
      </Popconfirm>
    );
  };

  // Columns for SINGLE / PARTIAL plans — their one due, with what's collected and left
  const oneTimeDueColumns = [
    {
      title: 'Due On',
      dataIndex: 'month',
      key: 'month',
      render: (date) => formatDate(date),
    },
    {
      title: 'Fee',
      key: 'total',
      render: (_, record) => `₹${dueTotal(record).toFixed(2)}`,
    },
    {
      title: 'Collected',
      key: 'paid',
      render: (_, record) => `₹${duePaid(record).toFixed(2)}`,
    },
    {
      title: 'Left',
      key: 'remaining',
      render: (_, record) => `₹${dueRemaining(record).toFixed(2)}`,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => {
        const tag = dueStatusTag(record);
        return <Tag color={tag.color}>{tag.label}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'action',
      render: (_, record) => {
        if (!canEditFees || !feePlan.canCollect(record)) return null;
        const openInvoice = feePlan.openInvoiceFor(record);
        return (
          <Space>
            <Button type="primary" size="small" icon={<DollarOutlined />} onClick={() => feePlan.openCollect(record)}>
              {feePlan.isPartialPlan ? 'Collect Payment' : 'Collect'}
            </Button>
            {!openInvoice && (
              <Button size="small" icon={<FileDoneOutlined />} onClick={() => feePlan.sendInvoice(record)} loading={feePlan.submitting}>
                Send Invoice
              </Button>
            )}
            {/* The server refuses while an invoice is open for the due — cancel it first */}
            {!openInvoice && renderMarkPaidNoBill(record)}
          </Space>
        );
      },
    },
  ];

  // Columns for INSTALLMENT fee accounts — shows installments, not bills
  const installmentColumns = [
    {
      title: 'No.',
      key: 'index',
      render: (_, __, index) => index + 1,
      width: 50,
    },
    {
      title: 'Due Month',
      dataIndex: 'month',
      key: 'month',
      render: (date) => formatDate(date, 'MMM YYYY'),
    },
    {
      title: 'Amount',
      key: 'amount',
      // amount + the reg fee folded into it (diploma installment #1)
      render: (_, record) => `₹${dueTotal(record).toFixed(2)}`,
    },
    {
      title: 'Invoice No.',
      key: 'invoiceNo',
      render: (_, record) => {
        const bill = getBillForInstallment(record);
        return bill ? `${bill.center_initial || ''}${bill.invoiceNo}` : '—';
      },
    },
    {
      title: 'Payment Date',
      key: 'paymentDate',
      render: (_, record) => {
        const bill = getBillForInstallment(record);
        if (bill && bill.status !== BILL_STATUS.PAID) return '-';
        if (bill) return formatDate(bill.payment_date);
        // Marked paid without a bill — fall back to when it was marked
        return record.paidDate ? formatDate(record.paidDate) : '—';
      },
    },
    {
      title: 'Bill Status',
      key: 'billStatus',
      render: (_, record) => {
        const bill = getBillForInstallment(record);
        if (!bill) return <Tag color="default">No Bill</Tag>;
        return <BillStatusTag status={bill.status} />;
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'paid' ? 'green' : status === 'billed' ? 'orange' : 'blue'}>
          {status === 'paid' ? 'Paid' : status === 'billed' ? 'Billed' : 'Pending'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'action',
      render: (_, record) => {

        if (!permissions.fee_tracker.edit.includes(user?.role)) return;

        const bill = getBillForInstallment(record);

        if (record.status === 'paid') {
          return (
            <Space>
              <Tag color="green" icon={<CheckCircleOutlined />}>Paid</Tag>
              {bill && (
                <Button
                  type="primary"
                  size="small"
                  ghost
                  icon={<PrinterOutlined />}
                  onClick={() => setViewBill(bill)}
                >
                  View / Print
                </Button>
              )}
              {bill?.status === BILL_STATUS.PAID && renderReverseButton(bill)}
            </Space>
          );
        }

        return (
          <Space>
            {/* If a bill exists and is unpaid, allow marking the bill as paid */}
            {bill?.status === BILL_STATUS.UNPAID && (
              <Button
                type="primary"
                size="small"
                icon={<CheckSquareOutlined />}
                onClick={() => handleMarkAsPaid(bill)}
              >
                Mark Bill Paid
              </Button>
            )}

            {/* No invoice yet: collect directly (creates the paid invoice), or send an
                invoice first for a student who wants one before paying */}
            {!bill && (
              <>
                <Button
                  type="primary"
                  size="small"
                  icon={<DollarOutlined />}
                  onClick={() => feePlan.openCollect(record)}
                >
                  Collect
                </Button>
                <Button
                  type="default"
                  size="small"
                  icon={<FileDoneOutlined />}
                  onClick={() => handleGenerateInstallmentBill(record)}
                  loading={loading}
                >
                  Send Invoice
                </Button>
              </>
            )}

            {/* Mark installment as paid directly (no bill) — only shown when no bill has been generated yet */}
            {record.status === 'pending' && renderMarkPaidNoBill(record)}
          </Space>
        );
      },
    },
  ];

  // Invoices & receipts of the plan (every collection is its own paid invoice)
  const billColumns = [
    {
      title: 'No.',
      key: 'index',
      render: (_, __, index) => index + 1,
      width: 50,
    },
    {
      title: 'Invoice No.',
      key: 'invoiceNo',
      render: (_, record) => `${record.center_initial || ''}${record.invoiceNo}`,
    },
    {
      title: 'Generated On',
      dataIndex: 'generated_on',
      key: 'generated_on',
      render: (date) => formatDate(date),
    },
    {
      title: 'Paid On',
      dataIndex: 'payment_date',
      key: 'payment_date',
      render: (date, record) => record?.status === BILL_STATUS.PAID ? formatDate(date) : '—',
    },
    {
      title: 'Total',
      dataIndex: 'total',
      key: 'total',
      render: (amt) => `₹${amt?.toFixed(2)}`,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <BillStatusTag status={status} />,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => {
        if (!permissions.fee_tracker.edit.includes(user?.role)) return null;
        if (record.subject !== 'course') return null;

        if (record.status === BILL_STATUS.PAID) {
          return (
            <Space>
              <Button
                type="primary"
                size="small"
                ghost
                icon={<PrinterOutlined />}
                onClick={() => setViewBill(record)}
              >
                View / Print
              </Button>
              {renderReverseButton(record)}
            </Space>
          );
        }

        // Draft bills must be finalized first; migration-closed and voided bills are cancelled
        if (record.status !== BILL_STATUS.UNPAID) return null;

        return (
          <Space>
            <Button
              type="primary"
              size="small"
              onClick={() => handleMarkAsPaid(record)}
            >
              Mark as Paid
            </Button>
            {renderReverseButton(record)}
          </Space>
        );
      },
    },
  ];

  return (
    <>
      <Modal
        title="Fee Tracker"
        visible={visible}
        onCancel={onCancel}
        footer={null}
        width={950}
      >
        {loading ? (
          <Spin />
        ) : error ? (
          <Alert message="Error" description={error} type="error" />
        ) : feeDetails ? (
          <div>
            <Row gutter={16} style={{ marginBottom: 20 }}>
              <Col span={6}>
                <div style={{ background: '#fff7d6', padding: 12, borderRadius: 8, textAlign: 'center' }}>
                  <Statistic title="Total Fees" value={feeDetails.summary.totalFees?.toFixed(2)} />
                </div>
              </Col>
              <Col span={6}>
                <div style={{ background: '#e6ffed', padding: 12, borderRadius: 8, textAlign: 'center' }}>
                  <Statistic title="Amount Paid" value={feeDetails.summary.amountPaid?.toFixed(2)} />
                </div>
              </Col>
              <Col span={6}>
                <div style={{ background: '#fff1f0', padding: 12, borderRadius: 8, textAlign: 'center' }}>
                  <Statistic title="Balance" value={feeDetails.summary.balance?.toFixed(2)} />
                </div>
              </Col>
              <Col span={6}>
                <Flex vertical align="center" justify="center" style={{ height: '100%', gap: '8px' }}>
                  {permissions.fee_tracker.edit.includes(user?.role) && (
                    !hasFeeAccount ? (
                      <Button
                        type="primary"
                        danger
                        ghost
                        icon={<ReloadOutlined />}
                        loading={loading}
                        size="small"
                        onClick={() => setCreateAccountModalOpen(true)}
                      >
                        Recreate Installments
                      </Button>
                    ) : (
                      isInstallment && (
                        <Popconfirm
                          title="Recreate Installments?"
                          description="This will delete future unpaid installments and re-create them starting from today. Proceed?"
                          onConfirm={handleRecreateInstallments}
                          okText="Yes, Recreate"
                          cancelText="No"
                          okButtonProps={{ danger: true }}
                        >
                          <Button
                            type="primary"
                            danger
                            ghost
                            icon={<ReloadOutlined />}
                            loading={loading}
                            size="small"
                          >
                            Recreate Installments
                          </Button>
                        </Popconfirm>
                      )
                    )
                  )}
                  {hasFeeAccount && canEditPlan && (
                    <Tooltip
                      title={feePlan.planLocked
                        ? 'Payments are already collected, so the type and fee can no longer be changed. Adjust unpaid dues, or reverse the collection first.'
                        : 'Fix a wrong fee type or amount entered at registration'}
                    >
                      <Button
                        icon={<EditOutlined />}
                        size="small"
                        disabled={feePlan.planLocked}
                        onClick={feePlan.openPlanEditor}
                      >
                        Edit Fee Plan
                      </Button>
                    </Tooltip>
                  )}
                  {(isInstallment || feePlan.isOneTimePlan) && canEditFees && (
                    <Button
                      icon={<SettingOutlined />}
                      size="small"
                      onClick={() => setInstallmentManagerOpen(true)}
                    >
                      {isInstallment ? 'Manage Installments' : 'Adjust Due'}
                    </Button>
                  )}
                  {permissions.fee_tracker.edit.includes(user?.role) && (
                    <Button
                      type="primary"
                      icon={<DollarOutlined />}
                      onClick={() => setAdditionalFeeModal(true)}
                      size="small"
                    >
                      Add Additional Fee
                    </Button>
                  )}
                </Flex>
              </Col>
            </Row>

            <div className='bg-[#fff1f0] flex gap-2 p-3 justify-evenly mb-[20px] rounded-lg text-sm'>
              <div className='flex flex-col gap-1 items-center'>
                <p className='text-stone-500'>Course Fee</p>
                <p className='text-base font-bold'>{feeDetails.summary?.total_course_fee?.toFixed(2)}</p>
              </div>
              <div className='flex flex-col gap-1 items-center'>
                <p className='text-stone-500'>Registration Fee</p>
                <p className='text-base font-bold'>{feeDetails.summary?.courseRegFee?.toFixed(2)}</p>
              </div>
              <div className='flex flex-col gap-1 items-center'>
                <p className='text-stone-500'>Additional Fees</p>
                <p className='text-base font-bold'>{(feeDetails.feeAccount?.totalAdditionalAmount || 0).toFixed(2)}</p>
              </div>
              <div className='flex flex-col gap-1 items-center'>
                <p className='text-stone-500'>Total Tax</p>
                <p className='text-base font-bold'>{feeDetails.summary?.totalTax?.toFixed(2)}</p>
              </div>
            </div>

            {/* Show installment-based table for monthly fee types */}
            {isInstallment ? (
              <>
                <Alert
                  message="Installment Fee Account"
                  description="Use 'Collect' when the student pays — it records the payment and creates its invoice. 'Send Invoice' raises an unpaid invoice first, for students who need one before paying."
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
                <Table
                  columns={installmentColumns}
                  dataSource={displayedInstallments}
                  rowKey="_id"
                  size="small"
                />
                {upcomingInstallments.length > 0 && (
                  <div className="flex justify-center mt-4">
                    <Button
                      type="dashed"
                      onClick={() => setShowAllInstallments(!showAllInstallments)}
                      style={{ borderColor: '#1890ff', color: '#1890ff' }}
                    >
                      {showAllInstallments
                        ? 'Show Less'
                        : `View All (${upcomingInstallments.length} upcoming remaining)`}
                    </Button>
                  </div>
                )}
              </>
            ) : feePlan.isOneTimePlan ? (
              <>
                <Alert
                  message={isPartialPayment ? 'Partial Fee Plan' : 'One Time Fee Plan'}
                  description={isPartialPayment
                    ? "Use 'Collect Payment' each time the student pays any amount — every payment gets its own invoice."
                    : "Use 'Collect' when the student pays — it records the payment and creates the invoice."}
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
                <Table
                  columns={oneTimeDueColumns}
                  dataSource={feePlan.dues}
                  rowKey="_id"
                  size="small"
                  pagination={false}
                />
                <Divider orientation="left">Invoices & Receipts</Divider>
                <Table columns={billColumns} dataSource={feePlan.courseBills} rowKey="_id" size="small" />
              </>
            ) : (
              <Table columns={billColumns} dataSource={feeDetails.bills} rowKey="_id" />
            )}

            {(feeDetails.feeAccount?.additionalFees?.length > 0) && (
              <div style={{ marginTop: 24 }}>
                <Divider orientation="left">Additional Fees</Divider>
                <Table
                  columns={[
                    { title: 'Date', dataIndex: 'payment_date', key: 'date', render: (date) => formatDate(date) },
                    { title: 'Description', dataIndex: 'description', key: 'desc' },
                    { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (amt) => `₹${amt?.toFixed(2)}` },
                    { title: 'Method', dataIndex: 'payment_method', key: 'method' },
                    { title: 'Invoice', dataIndex: 'invoiceNo', key: 'inv' },
                    {
                      title: 'Action',
                      key: 'action',
                      render: (_, record) => (
                        <Button
                          type="link"
                          icon={<PrinterOutlined />}
                          onClick={() => {
                            const bill = feeDetails.bills?.find(b => b._id === record.bill_id);
                            if (bill) setViewBill(bill);
                            else message.error("Bill not found");
                          }}
                        >
                          Print
                        </Button>
                      )
                    }
                  ]}
                  dataSource={feeDetails.feeAccount.additionalFees}
                  rowKey="_id"
                  size="small"
                  pagination={false}
                />
              </div>
            )}
          </div>
        ) : (
          <Alert message="No fee details found for this student." type="info" />
        )}
      </Modal>

      {/* View Bill Modal */}
      <Modal
        title={`Invoice ${viewBill?.center_initial || ''}${viewBill?.invoiceNo || ''}`}
        visible={!!viewBill}
        onCancel={() => setViewBill(null)}
        footer={null}
        width={1000}
        style={{ top: 20 }}
        destroyOnClose
      >
        {viewBill && (
          <Suspense fallback={<div className="flex justify-center py-10"><Spin /></div>}>
            <InvoicePdfPreview bill={viewBill} />
          </Suspense>
        )}
      </Modal >

      {/* Payment Modal */}
      < Modal
        title={`Payment - Invoice ${selectedBill?.invoiceNo}`}
        visible={paymentModal}
        onCancel={() => {
          setPaymentModal(false);
          form.resetFields();
          setSelectedBill(null);
          setUseWallet(false);
        }}
        onOk={handlePaymentSubmit}
        okText="Submit Payment"
        loading={loading}
        width={800}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ paidAmount: selectedBill?.total }}
        >
          <CustomInput name={"paidAmount"} label={"Paid Amount"} rules={[
            { required: true, message: 'Please enter paid amount' },
            {
              validator: (_, value) => {
                if (!value || value <= 0) {
                  return Promise.reject(new Error('Please enter a valid payment amount'));
                }
                return Promise.resolve();
              }
            }
          ]}
            type='number'
          />

          {(paidAmount > 0) && (
            <div className="mb-4 space-y-3">
              <Alert
                message={
                  paidAmount < (selectedBill?.total || 0) && feeDetails?.feeAccount?.type !== 'partial' ? "Insufficient Payment" :
                    paidAmount === (selectedBill?.total || 0) ? "Exact Payment" :
                      `Excess Payment: ₹${excessPayment.toFixed(2)}`
                }
                description={
                  paidAmount < (selectedBill?.total || 0) && feeDetails?.feeAccount?.type !== 'partial'
                    ? `Amount due: ₹${((selectedBill?.total || 0) - paidAmount).toFixed(2)}`
                    : paidAmount > (selectedBill?.total || 0)
                      ? `This amount will be credited to the wallet`
                      : ""
                }
                type={paidAmount < (selectedBill?.total || 0) && feeDetails?.feeAccount?.type !== 'partial' ? "error" : paidAmount > (selectedBill?.total || 0) ? "warning" : "success"}
                showIcon
                icon={paidAmount > (selectedBill?.total || 0) && feeDetails?.feeAccount?.type !== 'partial' ? <WalletOutlined /> : undefined}
                style={{ fontSize: "12px" }}
              />
            </div>
          )}

          {walletBalance > 0 && paidAmount > 0 && paidAmount <= (selectedBill?.total || 0) && (
            <Card className="mb-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200" style={{ borderLeft: "4px solid #1890ff" }}>
              <Space direction="vertical" className="w-full" size="middle">
                <div className="flex justify-between items-center">
                  <Flex vertical>
                    <p className="mb-1 text-sm text-gray-600">Available Wallet Balance</p>
                    <div className='flex gap-2 items-center'>
                      <WalletOutlined className="text-2xl text-blue-600" />
                      <p className="text-2xl font-bold text-blue-600">₹{walletBalance.toFixed(2)}</p>
                    </div>
                  </Flex>
                  {useWallet && (
                    <Tag color="success" icon={<CheckCircleOutlined />}>
                      Applied
                    </Tag>
                  )}
                </div>

                <Divider className="my-0" />

                <Checkbox
                  checked={useWallet}
                  onChange={(e) => {
                    setUseWallet(e.target.checked)
                    if (e.target.checked) {
                      form.setFieldValue("payment_method", "wallet");
                    }
                  }}
                  className="text-base"
                >
                  <span className="text-sm font-medium">Use wallet balance to reduce bill amount</span>
                </Checkbox>

                {useWallet && walletBalance > 0 && (
                  <Alert
                    message={`₹${walletDeduction.toFixed(2)} will be deducted from wallet`}
                    description={`Remaining payment required: ₹${((selectedBill?.total || 0) - walletDeduction).toFixed(2)} (Remaining wallet: ₹${(walletBalance - walletDeduction).toFixed(2)})`}
                    type="success"
                    showIcon
                    icon={<DollarOutlined />}
                    style={{ fontSize: "12px" }}
                  />
                )}

                {walletBalance < (selectedBill?.total || 0) && walletBalance > 0 && (
                  <p className="text-xs italic text-gray-500">
                    💡 Wallet balance is less than bill total. Remaining amount: ₹{((selectedBill?.total || 0) - walletBalance).toFixed(2)}
                  </p>
                )}
              </Space>
            </Card>
          )}

          <Form.Item label="Payment Method" name="payment_method">
            <Select placeholder="Select payment method (optional)" allowClear options={paymentMethods} />
          </Form.Item>

          <TransactionIdInput />

          <Form.Item label="Payment Date" name="payment_date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal >

      {/* Additional Fee Modal */}
      <Modal
        title="Add Additional Fee"
        visible={additionalFeeModal}
        onCancel={() => {
          setAdditionalFeeModal(false);
          additionalFeeForm.resetFields();
          setUseWalletForAdditional(false);
        }}
        onOk={handleAdditionalFeeSubmit}
        okText="Add Fee & Generate Bill"
        confirmLoading={loading}
        width={600}
      >
        <Form
          form={additionalFeeForm}
          layout="vertical"
        >
          <CustomInput
            name="amount"
            label="Amount (₹) — inclusive of tax"
            type="number"
            rules={[{ required: true, message: 'Please enter amount' }]}
          />
          <Form.Item label="GST Rate (%)" name="taxRate" initialValue={18}>
            <InputNumber
              min={0}
              max={100}
              style={{ width: '100%' }}
              formatter={(v) => `${v}%`}
              parser={(v) => v.replace('%', '')}
            />
          </Form.Item>
          <CustomInput
            name="description"
            label="Description / Reason"
            rules={[{ required: true, message: 'Please enter description' }]}
          />

          {walletBalance > 0 && additionalAmount > 0 && (
            <Card className="mb-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200" size="small">
              <Checkbox
                checked={useWalletForAdditional}
                onChange={(e) => {
                  setUseWalletForAdditional(e.target.checked);
                  if (e.target.checked) additionalFeeForm.setFieldValue("payment_method", "wallet");
                }}
              >
                Apply Wallet Balance (Available: ₹{walletBalance.toFixed(2)})
              </Checkbox>
              {useWalletForAdditional && (
                additionalWalletDeduction >= (additionalAmount || 0) ? (
                  <Alert
                    message={`₹${additionalWalletDeduction.toFixed(2)} will be deducted from wallet — fully covered`}
                    description="No additional cash payment required."
                    type="success"
                    showIcon
                    style={{ marginTop: 8, fontSize: '12px' }}
                  />
                ) : (
                  <Alert
                    message={`Wallet balance (₹${walletBalance.toFixed(2)}) is less than the fee amount`}
                    description={
                      <span>
                        💳 <strong>₹{additionalWalletDeduction.toFixed(2)}</strong> deducted from wallet (wallet zeroed out)
                        <br />
                        💵 <strong>₹{((additionalAmount || 0) - additionalWalletDeduction).toFixed(2)}</strong> to be collected as cash / other payment
                      </span>
                    }
                    type="warning"
                    showIcon
                    style={{ marginTop: 8, fontSize: '12px' }}
                  />
                )
              )}
            </Card>
          )}

          <Form.Item label="Payment Method" name="payment_method">
            <Select placeholder="Select payment method" options={paymentMethods} />
          </Form.Item>

          <TransactionIdInput />

          <Form.Item label="Payment Date" name="payment_date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <InstallmentManager
        feeAccountId={feeDetails?.feeAccount?._id}
        visible={installmentManagerOpen}
        onCancel={() => setInstallmentManagerOpen(false)}
        onSaved={refreshFeeDetails}
        oneTime={feePlan.isOneTimePlan}
      />

      <FeeCollectModal
        open={Boolean(feePlan.collectTarget)}
        due={feePlan.collectTarget}
        remaining={feePlan.collectRemaining}
        allowPartial={feePlan.isPartialPlan}
        walletBalance={walletBalance}
        submitting={feePlan.submitting}
        onSubmit={feePlan.submitCollect}
        onCancel={feePlan.closeCollect}
      />

      <FeePlanEditModal
        open={feePlan.planEditorOpen}
        initialValues={feePlan.planInitialValues}
        submitting={feePlan.submitting}
        onSubmit={feePlan.submitPlan}
        onCancel={feePlan.closePlanEditor}
      />

      {/* Create Fee Account / Recreate Installments Modal */}
      <Modal
        title="Recreate Installments (Create Fee Account)"
        visible={createAccountModalOpen}
        onCancel={() => {
          setCreateAccountModalOpen(false);
          createAccountForm.resetFields();
        }}
        onOk={handleCreateAccountSubmit}
        okText="Create & Recreate"
        confirmLoading={loading}
        width={500}
      >
        <Form
          form={createAccountForm}
          layout="vertical"
          initialValues={{
            startDate: dayjs(),
            totalInstallments: (student?.course_id?.duration?.type === 'month' && student.course_id.duration.count) || 6,
            registrationFee: true
          }}
        >
          <Form.Item
            label="Start Date"
            name="startDate"
            rules={[{ required: true, message: 'Please select start date' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="Total Installments"
            name="totalInstallments"
            rules={[{ required: true, message: 'Please enter total installments' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="registrationFee"
            valuePropName="checked"
          >
            <Checkbox>Add Registration Fee</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default FeeTracker;
