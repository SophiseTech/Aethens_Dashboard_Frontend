
import Invoice from '@pages/Bills/Components/Invoice';
import RecordPaymentModal from '@pages/Bills/Components/RecordPaymentModal';
import TransactionIdModal from '@pages/Bills/Components/TransactionIdModal';
import ZohoReasonModal from '@pages/Bills/Components/ZohoReasonModal';
import userStore from '@stores/UserStore';
import permissions from '@utils/permissions';
import { Button, Empty, message, Popconfirm, Spin, Tag } from 'antd';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useStore } from 'zustand';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { downloadPdf, toISTStartOfDayISO } from '@utils/helper';
import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import InvoicePdf from '@pages/Bills/Components/Invoice';
import InvoiceHtml from '@pages/Bills/Components/InvoiceHtml';
import PayOnlineButton from '@pages/Bills/Components/PayOnlineButton';
import PaymentConfirmation from '@pages/Bills/Components/PaymentConfirmation';
import usePaytmCheckout from '@/hooks/usePaytmCheckout';
import paymentService from '@services/Payment';
import { CheckSquareOutlined, DownloadOutlined, EditOutlined, LinkOutlined, ReloadOutlined, RestOutlined } from '@ant-design/icons';
import billStore from '@stores/BillStore';
import inventoryService from '@/services/Inventory';
import courseService from '@/services/Course';
import studentStore from '@stores/StudentStore';
import { BILL_STATUS_TAGS, CANCELLED_BILL_STATUSES, ROLES } from '@utils/constants';
import centersStore from '@stores/CentersStore';
import logger from '@utils/logger';
import { debounce } from 'lodash';

const GenerateBill = lazy(() => import('@pages/Bills/Components/GenerateBill'));
const ModalLoader = () => (
  <div className='flex fixed inset-0 z-50 justify-center items-center bg-black/40'>
    <div className='px-4 py-2 text-sm bg-white rounded-md shadow-md'>Loading…</div>
  </div>
);

function BillDetails() {
  const { bills, editBill, id, deleteBill, editMaterials } = useOutletContext();
  const [bill, setBill] = useState({});
  const { user } = useStore(userStore);
  const { students, getStudentsByCenter, total: studentTotal } = useStore(studentStore);
  const { selectedCenter } = useStore(centersStore);
  const nav = useNavigate();
  const invoiceRef = useRef(null);
  const { finalizeBill, resyncZoho, updateTransactionId, getZohoOrgConfig, zohoOrgConfig, selectedBill, selectedBillLoading, getBillById, markCourseBillPaid } = billStore();
  const [lineItems, setLineItems] = useState([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [externalTransaction, setExternalTransaction] = useState(null);

  const {
    startCheckout,
    loading: checkoutLoading,
    paymentResult,
    resetCheckout,
  } = usePaytmCheckout({
    onPaymentSuccess: (result) => {
      setExternalTransaction(result);
      setIsConfirmationOpen(true);
      if (id) getBillById(id);
    },
    onPaymentFailure: (result) => {
      setExternalTransaction(result);
      setIsConfirmationOpen(true);
    },
  });

  useEffect(() => {
    const paymentStatus = searchParams.get('paymentStatus');
    const orderId = searchParams.get('orderId');
    if (orderId && paymentStatus) {
      paymentService.getPaymentStatus(orderId).then((res) => {
        if (res) {
          setExternalTransaction(res);
          setIsConfirmationOpen(true);
          if (id) getBillById(id);
        }
      });
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('paymentStatus');
      newParams.delete('orderId');
      newParams.delete('billId');
      newParams.delete('msg');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, id, getBillById, setSearchParams]);

  // Zoho needs a reason to change a sent invoice: { mode: 'edit', values } holds a bill
  // edit until the reason is given; { mode: 'resync' } is a retry of a reason_required sync.
  const [zohoReasonRequest, setZohoReasonRequest] = useState(null);

  useEffect(() => {
    if (!id) return;
    const fromList = bills?.find(item => item._id === id);
    if (fromList) {
      setBill(fromList);
    } else if (selectedBill?._id === id) {
      // Resolved via the single-bill fetch below (deep link / bill on an unloaded page).
      setBill(selectedBill);
    } else {
      setBill({});
      getBillById(id);
    }
  }, [bills, id, selectedBill]);

  useEffect(() => {
    if (bill?.zoho?.syncStatus === 'synced' && !zohoOrgConfig) {
      getZohoOrgConfig();
    }
  }, [bill?.zoho?.syncStatus, zohoOrgConfig, getZohoOrgConfig]);

  const handleRetryZohoSync = async () => {
    if (!id) return;
    if (bill?.zoho?.syncStatus === 'reason_required') {
      setZohoReasonRequest({ mode: 'resync' });
      return;
    }
    await resyncZoho(id);
  };

  const handleRecordPayment = async (values) => {
    if (id && bill?.subject === "course") {
      // Keeps the student's fee plan in step (a plain bill edit would not)
      await markCourseBillPaid(id, { payment_date: values.payment_date, payment_method: values.payment_method, transaction_id: values.transaction_id || undefined });
      return;
    }
    if (id && bill) {
      editBill(id, { status: "paid", payment_date: values.payment_date, payment_method: values.payment_method, transaction_id: values.transaction_id || undefined });
      // Backend automatically deducts inventory when marking materials as collected
      editMaterials(bill._id, { status: "collected", collected_on: new Date() });
    }
  };

  const handleDeleteBill = async () => {
    if (id) {
      await deleteBill(id);
      nav('/manager/bills');
    }
  };

  const handleFinalize = async () => {
    if (id && bill) {
      await finalizeBill(id, { /* No immediate payment params here since standard finalize */ });
    }
  };

  const [itemsSearching, setItemsSearching] = useState(false);

  const debouncedItemSearch = useMemo(
    () =>
      debounce(async (value, itemType, centerId) => {
        try {
          // Prefer the bill's own center so admins search the inventory the bill deducts from
          const effectiveCenterId =
            user.role === ROLES.MANAGER ? user?.center_id : (centerId || selectedCenter);

          if (!effectiveCenterId || effectiveCenterId === 'all') return;

          const response = await inventoryService.getCenterInventoryItems(
            effectiveCenterId,
            0,
            10,
            {
              searchQuery: value,
              type: itemType,
            }
          );

          if (response?.items) {
            const mappedItems = response.items.map((record) => ({
              ...record.item_id,
              rate: record.rate,
              discount: record.discount,
              taxes: record.tax,
              quantity: record.quantity,
              type: record.type,
            }));

            setLineItems(mappedItems);
          }
        } finally {
          setItemsSearching(false);
        }
      }, 300),
    [user.role, user?.center_id, selectedCenter]
  );

  // Spinner starts on the keystroke so the debounce window doesn't show "No data"
  const handleSearch = (...args) => {
    setItemsSearching(true);
    debouncedItemSearch(...args);
  };

  useEffect(() => {
    return () => {
      debouncedItemSearch.cancel();
    };
  }, [debouncedItemSearch]);

  useEffect(() => {
    if (!bill?.items?.length) return;
    setLineItems((prev) => {
      const existingIds = new Set(prev.map(item => item._id));
      const merged = [...prev];
      bill.items.forEach((item) => {
        const id = item.item || item._id || item.name;
        if (!existingIds.has(id)) {
          merged.push({ ...item, _id: id, type: bill.subject });
        }
      });
      return merged;
    });
  }, [bill]);
  logger.debug("Students: ", students)

  const customersOptions = useMemo(() => {
    const base = students?.map(item => ({ label: item.username, value: item._id, data: item?.wallet })) || [];
    const currentId = bill?.generated_for?._id || bill?.generated_for;
    const hasCurrent = base.some(option => option.value === currentId);
    if (currentId && !hasCurrent) {
      return [{ label: bill?.generated_for?.username || "Current Customer", value: currentId, data: bill?.generated_for?.wallet }, ...base];
    }
    return base;
  }, [students, bill]);

  const saveBillEdit = async (values, zohoUpdateReason) => {
    await editBill(id, {
      ...values,
      generated_on: toISTStartOfDayISO(values.generated_on),
      // status: 'draft',
      saveAsDraft: values.status === 'draft',
      invoiceNo: bill?.invoiceNo,
      center_initial: bill?.center_initial,
      ...(zohoUpdateReason ? { zohoUpdateReason } : {})
    });
  };

  const handleEditDraftSave = async (values) => {
    if (!id) return;
    logger.debug(values)
    // The invoice already exists in Zoho — ask for the change reason before saving.
    if (bill?.status !== 'draft' && bill?.zoho?.invoiceId) {
      setZohoReasonRequest({ mode: 'edit', values });
      return;
    }
    await saveBillEdit(values);
  };

  const handleZohoReasonSubmit = async (reason) => {
    if (zohoReasonRequest?.mode === 'edit') {
      await saveBillEdit(zohoReasonRequest.values, reason);
    } else {
      await resyncZoho(id, reason);
    }
    setZohoReasonRequest(null);
  };

  const billResolved = Boolean(bill?._id);
  // Voided / migration-closed: kept as a record only — no payment, edit or delete
  const isCancelled = CANCELLED_BILL_STATUSES.includes(bill?.status);
  return (
    <div className='flex flex-col rounded-xl lg:flex-1 lg:h-full lg:overflow-auto bg-card'>
      <div className='border-b border-border flex justify-between | p-5 2xl:p-10'>
        <div className='flex items-center gap-3'>
          <h1 className='font-bold | max-2xl:text-xl 2xl:text-2xl'>Preview</h1>
          {(bill?.status === 'draft' || !bill?.invoiceNo) && (
            <Tag color='orange' className='font-semibold'>DRAFT</Tag>
          )}
          {isCancelled && (
            <Tag color='red' className='font-semibold'>
              {(BILL_STATUS_TAGS[bill.status]?.label || 'Cancelled').toUpperCase()}
            </Tag>
          )}
        </div>
        <div className='flex gap-2'>
          {(bill?.status === 'unpaid') && permissions.bills?.edit_unpaid?.includes(user.role) && (
            <Button
              className='rounded-full'
              color='default'
              icon={<EditOutlined />}
              variant='outlined'
              onClick={() => setIsEditModalOpen(true)}
            >
              Edit Bill
            </Button>
          )}
          {bill?.status === 'draft' && permissions.bills?.edit_draft?.includes(user.role) && (
            <Button
              className='rounded-full'
              color='default'
              icon={<EditOutlined />}
              variant='outlined'
              onClick={() => setIsEditModalOpen(true)}
            >
              Edit Draft
            </Button>
          )}
          {bill?.status === 'draft' && permissions.bills?.finalize?.includes(user.role) && (
            <Popconfirm
              title="Finalize Draft"
              description="Finalizing this will assign an invoice number and make it official. Proceed?"
              onConfirm={handleFinalize}
            >
              <Button
                className='rounded-full'
                color='primary'
                icon={<CheckSquareOutlined />}
                variant='solid'
                type='primary'
              >
                Finalize Draft
              </Button>
            </Popconfirm>
          )}
          {permissions.bills?.record_payment?.includes(user.role) && bill?.status !== 'draft' && !isCancelled &&
            <RecordPaymentModal handleRecordPayment={handleRecordPayment} bill={bill} />
          }

          {bill?.status === 'paid' && permissions.bills?.edit_transaction_id?.includes(user.role) && (
            <TransactionIdModal bill={bill} onSave={(transactionId) => updateTransactionId(bill._id, transactionId)} />
          )}

          {user.role === 'student' && bill?.status === 'unpaid' && (
            <PayOnlineButton
              bill={bill}
              onPay={(billId) => startCheckout(billId)}
              loading={checkoutLoading}
            />
          )}

          {bill?.zoho?.syncStatus === 'synced' && zohoOrgConfig?.organizationId && (
            <Button
              className='rounded-full'
              color='default'
              icon={<LinkOutlined />}
              variant='outlined'
              onClick={() => {
                const region = zohoOrgConfig.accountsDomain?.match(/accounts\.zoho\.(.+)$/)?.[1] || 'in';
                window.open(
                  `https://books.zoho.${region}/app/${zohoOrgConfig.organizationId}#/invoices/${bill.zoho.invoiceId}`,
                  '_blank',
                  'noopener,noreferrer'
                );
              }}
            >
              {bill.zoho.invoiceNumber ? `View in Zoho (${bill.zoho.invoiceNumber})` : 'View in Zoho'}
            </Button>
          )}

          {['failed', 'reason_required', 'void_failed'].includes(bill?.zoho?.syncStatus) && permissions.bills?.zoho_resync?.includes(user.role) && (
            <Button
              className='rounded-full'
              color='default'
              icon={<ReloadOutlined />}
              variant='outlined'
              onClick={handleRetryZohoSync}
            >
              {bill.zoho.syncStatus === 'void_failed' ? 'Retry Zoho Void' : 'Retry Zoho Sync'}
            </Button>
          )}


          <PDFDownloadLink
            document={<InvoicePdf bill={bill} />}
            fileName={`INV-${bill?.invoiceNo ? `${bill?.center_initial || bill?.center_id?.center_initial || ''}${bill?.invoiceNo}` : 'Draft'}.pdf`}
          >
            {({ loading, url, error }) => (
              <Button
                className='rounded-full'
                color='blue'
                icon={<DownloadOutlined />}
                variant='outlined'
              >
                {loading ? 'Preparing PDF...' : 'Download'}
              </Button>
            )}
          </PDFDownloadLink>

          {permissions.bills?.delete?.includes(user.role) && !isCancelled &&
            <Popconfirm
              title="Delete Bill"
              description="Are you sure to delete this bill?"
              onConfirm={handleDeleteBill}
            >
              <Button
                className='rounded-full'
                color='red'
                icon={<RestOutlined />}
                variant='outlined'
              >
                Delete
              </Button>
            </Popconfirm>
          }
        </div>
      </div>
      <div className='lg:flex-1 lg:overflow-auto h-auto lg:h-full | p-5 lg:p-10'>
        {!billResolved ? (
          <div className='flex justify-center items-center w-full' style={{ minHeight: 600 }}>
            {selectedBillLoading ? <Spin size='large' /> : <Empty description='Bill not found' />}
          </div>
        ) : /android/i.test(navigator.userAgent) ? (
          // Android Chrome cannot render blob: PDFs inside iframes — shows "Open in" instead.
          // Use a plain HTML preview for Android; PDFViewer works fine on iOS/iPad/desktop.
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'auto', minHeight: 600 }}>
            <InvoiceHtml bill={bill} />
          </div>
        ) : (
          <PDFViewer width="100%" height="1000">
            <InvoicePdf bill={bill} />
          </PDFViewer>
        )}
      </div>

      <Suspense fallback={isEditModalOpen ? <ModalLoader /> : null}>
        {isEditModalOpen && (
          <GenerateBill
            bill={bill}
            isModalOpen={isEditModalOpen}
            handleCancel={() => setIsEditModalOpen(false)}
            handleOk={() => setIsEditModalOpen(false)}
            items={lineItems}
            customersOptions={customersOptions}
            customers={students}
            onSave={handleEditDraftSave}
            invoiceNo={bill?.invoiceNo}
            center_initial={bill?.center_initial}
            onSearch={handleSearch}
            itemsLoading={itemsSearching}
          />
        )}
      </Suspense>

      <PaymentConfirmation
        isOpen={isConfirmationOpen}
        onClose={() => {
          setIsConfirmationOpen(false);
          setExternalTransaction(null);
          resetCheckout();
          if (id) getBillById(id);
        }}
        transaction={externalTransaction || paymentResult}
        bill={bill}
        onRetry={() => {
          setIsConfirmationOpen(false);
          startCheckout(bill?._id);
        }}
      />

      <ZohoReasonModal
        open={Boolean(zohoReasonRequest)}
        title={zohoReasonRequest?.mode === 'edit' ? 'Reason for changing this invoice' : 'Update invoice in Zoho'}
        description={
          zohoReasonRequest?.mode === 'edit'
            ? `This invoice is already in Zoho Books${bill?.zoho?.invoiceNumber ? ` (${bill.zoho.invoiceNumber})` : ''}. Zoho requires a reason to change it.`
            : 'This invoice was changed and Zoho Books requires a reason to update it.'
        }
        submitLabel={zohoReasonRequest?.mode === 'edit' ? 'Save changes' : 'Sync to Zoho'}
        onSubmit={handleZohoReasonSubmit}
        onCancel={() => {
          if (zohoReasonRequest?.mode === 'edit') message.info('Bill changes were not saved');
          setZohoReasonRequest(null);
        }}
      />
    </div>
  );
}

export default BillDetails;
