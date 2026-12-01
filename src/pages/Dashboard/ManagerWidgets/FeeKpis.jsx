import { useMemo } from 'react';
import { useStore } from 'zustand';
import { Button, Card, Col, DatePicker, Row, Space, Table, Tag, Empty, Typography, Spin, Tooltip } from 'antd';
import { WarningOutlined, ClockCircleOutlined, CalendarOutlined, ExclamationCircleOutlined, InfoCircleOutlined, DownloadOutlined, SendOutlined, ReloadOutlined } from '@ant-design/icons';
import DataDisplay from '@pages/Dashboard/Components/DataDisplay';
import EChart from '@pages/Dashboard/Chart/EChart';
import FeeTracker from '@pages/Students/Component/FeeTracker';
import FeeReminderModal from '@pages/Dashboard/ManagerWidgets/FeeReminderModal';
import BulkFeeReminderModal from '@pages/Dashboard/ManagerWidgets/BulkFeeReminderModal';
import FeeReminderHistoryModal from '@pages/Dashboard/ManagerWidgets/FeeReminderHistoryModal';
import FeeReminderAction, { LastReminderCell } from '@pages/Dashboard/ManagerWidgets/FeeReminderAction';
import useFeeKpis from '@hooks/useFeeKpis';
import useMonthDues from '@hooks/useMonthDues';
import { FEE_TYPE_TAGS } from '@utils/feeDues';
import userStore from '@stores/UserStore';
import permissions from '@utils/permissions';
import dayjs from 'dayjs';

const { Text } = Typography;

const FeeTypeTag = ({ type }) => {
  const tag = FEE_TYPE_TAGS[type] || { label: type || '—', color: 'default' };
  return <Tag color={tag.color}>{tag.label}</Tag>;
};

// Plain-language help for every Fee KPI (info icons). Figures cover active students with an
// active fee plan in the selected center. A one-time / partial fee is due in the month the
// student registered; an installment in its own month. Every due has until the end of its
// month before it counts as overdue.
const HELP = {
  totalOverdue: 'Fees still unpaid after the end of the month they were due — installments from earlier months, and one-time / partial fees from before this month (only the unpaid part). Includes the "No due date" amount, if shown.',
  defaulters: 'Number of students with at least one overdue fee.',
  dueThisMonth: 'Fees due this month that are not yet paid: this month\'s installments, and one-time / partial fees of students who registered this month (unpaid part only). Also includes last month\'s unpaid installment for students with no installment this month (tagged "Carried Over").',
  lapsed: 'Installment students whose schedule has ended — their last installment is paid and in a past month — who are still active with nothing added for this month. Decide whether they need a new fee or should be marked inactive.',
  aging: 'Overdue amount grouped by how many days it has been overdue, counted from the end of the month the fee was due.',
  noDueDate: 'Older one-time / partial plans that haven\'t been converted to the new fee plan yet, so they have no due date to age against. Counted by their balance. Opening the student\'s Fees tab (or the migration script) converts them.',
  topDefaulters: 'Students with overdue fees, largest amount first. Click a row to open the student\'s fee tracker.',
  oldest: 'Days since the student\'s oldest overdue fee became overdue.',
  overdueAmount: 'Total of all the student\'s overdue fees (unpaid part only).',
  dueThisMonthTable: 'Each student\'s unpaid fee due in the selected month (same rule as "Due This Month", including carried-over installments). Click a row to open the fee tracker, send a reminder (once per student per day), or view reminder history.',
  lastReminder: 'When the last fee reminder was sent to the student, by whom, and its WhatsApp status (queued → sent → delivered → read, or failed — hover for the reason). Use Refresh to update statuses after a bulk send.',
  lapsedTable: 'Students whose installment schedule has run out but who are still continuing. Click a row to open the fee tracker.',
  type: 'Installment = monthly plan; One time = full fee due at registration; Partial = fee paid in parts.',
};

// A title or column header with an info icon
const WithHelp = ({ children, help }) => (
  <span>
    {children}
    <Tooltip title={help}>
      <InfoCircleOutlined className='ml-1 text-xs text-gray-400 cursor-help' />
    </Tooltip>
  </span>
);

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

function FeeKpis() {
  const {
    kpis,
    loading,
    selectedStudent,
    modalVisible,
    openStudent,
    closeModal,
    reminderRow,
    openReminder,
    closeReminder,
    bulkReminderOpen,
    openBulkReminder,
    closeBulkReminder,
    historyStudent,
    openHistory,
    closeHistory,
  } = useFeeKpis();
  const { month, monthKey, setMonth, dues, loading: duesLoading, refresh: refreshDues, exportDues } = useMonthDues();
  const { user } = useStore(userStore);
  const canSendReminder = permissions.fee_reminder.send.includes(user?.role);

  const aging = kpis?.overdue?.aging;

  const agingOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false } },
    xaxis: { categories: ['0-15 days', '16-30 days', '31+ days'] },
    colors: ['#F5A623'],
    plotOptions: { bar: { borderRadius: 4, columnWidth: '45%' } },
    dataLabels: { enabled: false },
    tooltip: { y: { formatter: (val) => formatCurrency(val) } },
  }), []);

  const agingSeries = aging
    ? [{ name: 'Overdue Amount', data: [aging['0-15'].amount, aging['16-30'].amount, aging['31+'].amount] }]
    : [];

  const hasAgingData = aging && (aging['0-15'].amount + aging['16-30'].amount + aging['31+'].amount) > 0;
  const undatedAmount = kpis?.overdue?.undated?.amount || 0;

  const defaulterColumns = [
    { title: 'Student', dataIndex: 'studentName', key: 'studentName' },
    {
      title: <WithHelp help={HELP.type}>Type</WithHelp>,
      dataIndex: 'type',
      key: 'type',
      render: (type) => <FeeTypeTag type={type} />,
    },
    {
      title: <WithHelp help={HELP.overdueAmount}>Overdue Amount</WithHelp>,
      dataIndex: 'overdueAmount',
      key: 'overdueAmount',
      render: (amount) => <Text strong className='text-red-500'>{formatCurrency(amount)}</Text>,
    },
    {
      title: <WithHelp help={HELP.oldest}>Oldest</WithHelp>,
      dataIndex: 'oldestOverdueDays',
      key: 'oldestOverdueDays',
      render: (days) => days ? `${days}d` : '-',
    },
    {
      title: <WithHelp help={HELP.lastReminder}>Last Reminder</WithHelp>,
      dataIndex: 'reminder',
      key: 'reminder',
      render: (reminder) => <LastReminderCell reminder={reminder} />,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <FeeReminderAction
          canSend={canSendReminder}
          reminder={row.reminder}
          disabledReason={!row.oldestOverdueDate ? 'No fixed due date to remind against' : undefined}
          onHistory={() => openHistory(row)}
          onSend={() => openReminder({
            studentId: row.studentId,
            studentName: row.studentName,
            amount: row.overdueAmount,
            dueDate: row.oldestOverdueDate,
          })}
        />
      ),
    },
  ];

  const lapsedColumns = [
    { title: 'Student', dataIndex: 'studentName', key: 'studentName' },
    {
      title: 'Last Paid Month',
      dataIndex: 'lastPaidMonth',
      key: 'lastPaidMonth',
      render: (month) => dayjs(month).format('MMM YYYY'),
    },
  ];

  const dueThisMonthColumns = [
    { title: 'Student', dataIndex: 'studentName', key: 'studentName' },
    {
      title: <WithHelp help={HELP.type}>Type</WithHelp>,
      dataIndex: 'type',
      key: 'type',
      render: (type) => <FeeTypeTag type={type} />,
    },
    {
      title: 'Due Month',
      dataIndex: 'dueMonth',
      key: 'dueMonth',
      render: (month, row) => (
        <>
          {dayjs(month).format('MMM YYYY')}
          {row.carriedOver && <Tag color='volcano' className='ml-1'>Carried Over</Tag>}
        </>
      ),
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount) => <Text strong>{formatCurrency(amount)}</Text>,
    },
    {
      title: <WithHelp help={HELP.lastReminder}>Last Reminder</WithHelp>,
      dataIndex: 'reminder',
      key: 'reminder',
      render: (reminder) => <LastReminderCell reminder={reminder} />,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <FeeReminderAction
          canSend={canSendReminder}
          reminder={row.reminder}
          onHistory={() => openHistory(row)}
          onSend={() => openReminder({
            studentId: row.studentId,
            studentName: row.studentName,
            amount: row.amount,
            dueDate: row.dueMonth,
          })}
        />
      ),
    },
  ];

  return (
    <Card
      className='w-full border border-border'
      title={
        <div className='flex gap-2 items-center'>
          <WarningOutlined />
          <span>Fee KPIs</span>
        </div>
      }
      loading={loading && !kpis}
    >
      <Spin spinning={loading && !!kpis}>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <DataDisplay
            title='Total Overdue'
            tooltip={HELP.totalOverdue}
            count={formatCurrency(kpis?.overdue?.totalAmount)}
            // prefix='₹'
            icon={<WarningOutlined className='text-xl text-white' />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <DataDisplay
            title='Defaulters'
            tooltip={HELP.defaulters}
            count={kpis?.overdue?.defaultersCount}
            icon={<ExclamationCircleOutlined className='text-xl text-white' />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <DataDisplay
            title='Due This Month'
            tooltip={HELP.dueThisMonth}
            count={formatCurrency(kpis?.dueThisMonth?.amount)}
            // prefix='₹'
            icon={<CalendarOutlined className='text-xl text-white' />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <DataDisplay
            title='Needs Current-Month Fee'
            tooltip={HELP.lapsed}
            count={kpis?.lapsedActive?.count}
            icon={<ClockCircleOutlined className='text-xl text-white' />}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} className='mt-4'>
        <Col xs={24} lg={8}>
          <Card size='small' title={<WithHelp help={HELP.aging}>Overdue Aging</WithHelp>} className='h-full'>
            {hasAgingData ? (
              <EChart series={agingSeries} options={agingOptions} type='bar' height={220} />
            ) : (
              !undatedAmount && <Empty description='No overdue fees' image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
            {undatedAmount > 0 && (
              // Older one-time/partial accounts not yet given a due date — part of Total Overdue
              <Text type='secondary' className='block mt-2 text-xs'>
                <WithHelp help={HELP.noDueDate}>
                  No due date: <Text strong>{formatCurrency(undatedAmount)}</Text> ({kpis.overdue.undated.count} older one-time/partial accounts)
                </WithHelp>
              </Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card size='small' title={<WithHelp help={HELP.topDefaulters}>Top Defaulters</WithHelp>} className='h-full'>
            <Table
              size='small'
              rowKey={(row) => row.studentId}
              dataSource={kpis?.topDefaulters || []}
              columns={defaulterColumns}
              pagination={false}
              locale={{ emptyText: <Empty description='No defaulters' image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              onRow={(row) => ({ onClick: () => openStudent(row.studentId), className: 'cursor-pointer' })}
              scroll={{ y: 240 }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className='mt-4'>
        <Col xs={24}>
          <Card
            size='small'
            title={
              <WithHelp help={HELP.dueThisMonthTable}>
                Due in {month.format('MMM YYYY')}
                {dues && <Text type='secondary' className='ml-2 text-xs font-normal'>{dues.count} · {formatCurrency(dues.amount)}</Text>}
              </WithHelp>
            }
            extra={
              <Space wrap size={8}>
                <DatePicker
                  picker='month'
                  size='small'
                  format='MMM YYYY'
                  value={month}
                  onChange={setMonth}
                  allowClear={false}
                />
                <Tooltip title='Reload the list and reminder statuses'>
                  <Button size='small' icon={<ReloadOutlined />} onClick={refreshDues} loading={duesLoading} />
                </Tooltip>
                <Button size='small' icon={<DownloadOutlined />} onClick={exportDues} disabled={!dues?.students?.length}>
                  Export
                </Button>
                {canSendReminder && (
                  <Button size='small' type='primary' icon={<SendOutlined />} onClick={openBulkReminder} disabled={!dues?.students?.length}>
                    Bulk Send
                  </Button>
                )}
              </Space>
            }
          >
            <Table
              size='small'
              rowKey={(row, index) => `${row.studentId}-${index}`}
              dataSource={dues?.students || []}
              columns={dueThisMonthColumns}
              loading={duesLoading}
              pagination={false}
              locale={{ emptyText: <Empty description={`Nothing due in ${month.format('MMM YYYY')}`} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              onRow={(row) => ({ onClick: () => openStudent(row.studentId), className: 'cursor-pointer' })}
              scroll={{ y: 300 }}
            />
          </Card>
        </Col>
        <Col xs={24}>
          <Card size='small' title={<WithHelp help={HELP.lapsedTable}>Needs Current-Month Fee (Continuing Without Billing)</WithHelp>}>
            <Table
              size='small'
              rowKey={(row) => row.studentId}
              dataSource={kpis?.lapsedActive?.students || []}
              columns={lapsedColumns}
              pagination={false}
              locale={{ emptyText: <Empty description='All caught up' image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              onRow={(row) => ({ onClick: () => openStudent(row.studentId), className: 'cursor-pointer' })}
              scroll={{ y: 200 }}
            />
          </Card>
        </Col>
      </Row>
      </Spin>

      {reminderRow && <FeeReminderModal row={reminderRow} onClose={closeReminder} />}
      {bulkReminderOpen && <BulkFeeReminderModal month={month} monthKey={monthKey} onClose={closeBulkReminder} />}
      {historyStudent && <FeeReminderHistoryModal student={historyStudent} onClose={closeHistory} />}

      {modalVisible && selectedStudent && (
        <FeeTracker
          student={selectedStudent}
          visible={modalVisible}
          onCancel={closeModal}
        />
      )}
    </Card>
  );
}

export default FeeKpis;
