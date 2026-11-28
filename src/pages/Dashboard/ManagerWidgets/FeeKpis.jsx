import { useMemo } from 'react';
import { useStore } from 'zustand';
import { Button, Card, Col, Row, Table, Tag, Empty, Typography, Spin, Tooltip } from 'antd';
import { WarningOutlined, ClockCircleOutlined, CalendarOutlined, ExclamationCircleOutlined, MessageOutlined, InfoCircleOutlined } from '@ant-design/icons';
import DataDisplay from '@pages/Dashboard/Components/DataDisplay';
import EChart from '@pages/Dashboard/Chart/EChart';
import FeeTracker from '@pages/Students/Component/FeeTracker';
import FeeReminderModal from '@pages/Dashboard/ManagerWidgets/FeeReminderModal';
import useFeeKpis from '@hooks/useFeeKpis';
import userStore from '@stores/UserStore';
import permissions from '@utils/permissions';
import dayjs from 'dayjs';

const { Text } = Typography;

// Fee plan type of a KPI row: monthly installments, or a one-time / partial plan's due
const FEE_TYPE_TAGS = {
  installment: { label: 'Installment', color: 'purple' },
  single: { label: 'One time', color: 'orange' },
  partial: { label: 'Partial', color: 'gold' },
};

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
  dueThisMonthTable: 'Each student\'s unpaid fee due this month. Click a row to open the fee tracker, or send a reminder.',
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
  } = useFeeKpis();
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
    ...(canSendReminder ? [{
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Button
            size='small'
            icon={<MessageOutlined />}
            disabled={!row.oldestOverdueDate}
            title={!row.oldestOverdueDate ? 'No fixed due date to remind against' : undefined}
            onClick={() => openReminder({
              studentId: row.studentId,
              studentName: row.studentName,
              amount: row.overdueAmount,
              dueDate: row.oldestOverdueDate,
            })}
          >
            Reminder
          </Button>
        </div>
      ),
    }] : []),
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
    ...(canSendReminder ? [{
      title: 'Action',
      key: 'action',
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Button
            size='small'
            icon={<MessageOutlined />}
            onClick={() => openReminder({
              studentId: row.studentId,
              studentName: row.studentName,
              amount: row.amount,
              dueDate: row.dueMonth,
            })}
          >
            Reminder
          </Button>
        </div>
      ),
    }] : []),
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
        <Col xs={24} lg={12}>
          <Card size='small' title={<WithHelp help={HELP.dueThisMonthTable}>Due This Month</WithHelp>}>
            <Table
              size='small'
              rowKey={(row, index) => `${row.studentId}-${index}`}
              dataSource={kpis?.dueThisMonth?.students || []}
              columns={dueThisMonthColumns}
              pagination={false}
              locale={{ emptyText: <Empty description='Nothing due this month' image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              onRow={(row) => ({ onClick: () => openStudent(row.studentId), className: 'cursor-pointer' })}
              scroll={{ y: 200 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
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
