import { Card, Row, Col, Statistic, Divider, Tag, Tooltip, Progress } from 'antd';
import {
    ArrowUpOutlined,
    BookOutlined,
    ToolOutlined,
    InfoCircleOutlined,
} from '@ant-design/icons';
import billStore from '@stores/BillStore';
import { useStore } from 'zustand';
import { useNavigate } from 'react-router-dom';
import EnrolledStudentsCard from '@pages/Dashboard/ManagerWidgets/EnrolledStudentsCard';

const fmt = (val) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(val || 0);

// Theme colors
const PRIMARY = '#4F651E';
const SECONDARY = '#C6A936';
const DANGER = '#c0392b';

function FinancialSummary() {
    const { summary } = useStore(billStore);
    const navigate = useNavigate();

    const totalResult = summary?.totalResult || {};
    const totalSplit = summary?.totalSplit || {};
    const lifetimeDue = summary?.lifetimeDue || {};

    // Expected = course fees due in the range on the fee plans (paid or not); compared with
    // course fees actually collected on bills in the same range. Course invoices are only
    // raised when money is collected, so course "Pending" comes from the plans (dues in the
    // range still uncollected), not from unpaid bills. Materials stay bill-based.
    const expectedFees = summary?.projectedIncome?.selectedRange || 0;
    const collectedFees = totalSplit?.fees?.totalPaid || 0;
    const expectedRate = expectedFees ? Math.round((collectedFees / expectedFees) * 100) : 0;
    const coursePending = summary?.projectedIncome?.unpaidInRange ?? (totalSplit?.fees?.totalUnpaid || 0);
    const materialsPending = totalSplit?.materials?.totalUnpaid || 0;
    const totalPending = coursePending + materialsPending;

    const collectionBase = expectedFees + (totalSplit?.materials?.totalIncome || 0);
    const collectionRate = collectionBase
        ? Math.min(100, Math.round(((collectedFees + (totalSplit?.materials?.totalPaid || 0)) / collectionBase) * 100))
        : 0;

    const rateColor =
        collectionRate >= 80 ? PRIMARY : collectionRate >= 50 ? SECONDARY : DANGER;
    const expectedRateColor =
        expectedRate >= 80 ? PRIMARY : expectedRate >= 50 ? SECONDARY : DANGER;

    return (
        <Card
            className="border border-border w-full"
            title={
                <div className="flex items-center gap-2">
                    <ArrowUpOutlined style={{ color: PRIMARY }} />
                    <span>Financial Summary</span>
                </div>
            }
        >
            {/* ──── Top Stats Row ──── */}
            <Row gutter={[16, 16]}>
                {/* Enrolled Students */}
                <Col xs={12} sm={8} lg={6}>
                    <EnrolledStudentsCard />
                </Col>

                {/* Total Billed */}
                <Col xs={12} sm={8} lg={6}>
                    <Card size="small" className="border border-border text-center bg-card">
                        <Statistic
                            title={
                                <Tooltip title="Invoices raised in the period. Course invoices are raised when fees are collected (or sent on request), so compare collections with Expected Fees.">
                                    <span className="text-xs text-gray-500">Total Billed</span>
                                </Tooltip>
                            }
                            value={totalResult.totalIncome}
                            precision={0}
                            prefix="₹"
                            valueStyle={{ color: PRIMARY, fontSize: 18 }}
                            formatter={(v) => Number(v).toLocaleString('en-IN')}
                        />
                    </Card>
                </Col>

                {/* Collected */}
                <Col xs={12} sm={8} lg={6}>
                    <Card size="small" className="border border-border text-center bg-card">
                        <Statistic
                            title={<span className="text-xs text-gray-500">Collected</span>}
                            value={totalResult.totalPaid}
                            precision={0}
                            prefix="₹"
                            valueStyle={{ color: PRIMARY, fontSize: 18 }}
                            formatter={(v) => Number(v).toLocaleString('en-IN')}
                        />
                    </Card>
                </Col>

                {/* Pending — clickable */}
                <Col xs={12} sm={8} lg={6}>
                    <Tooltip title="Course fees due in the period and not yet collected (from fee plans), plus unpaid material bills. Click to view unpaid bills.">
                        <Card
                            size="small"
                            className="border border-border text-center bg-card cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => navigate('/manager/bills?status=unpaid')}
                        >
                            <Statistic
                                title={<span className="text-xs text-gray-500">Pending ↗</span>}
                                value={totalPending}
                                precision={0}
                                prefix="₹"
                                valueStyle={{ color: DANGER, fontSize: 18 }}
                                formatter={(v) => Number(v).toLocaleString('en-IN')}
                            />
                        </Card>
                    </Tooltip>
                </Col>

                {/* Collection Rate */}
                <Col xs={12} sm={8} lg={6}>
                    <Card size="small" className="border border-border text-center bg-card">
                        <div className="flex flex-col items-center justify-center gap-1">
                            <Tooltip title="Course fees collected ÷ Expected Fees, together with material bills paid ÷ billed">
                                <span className="text-xs text-gray-500">Collection Rate</span>
                            </Tooltip>
                            <Progress
                                type="circle"
                                percent={collectionRate}
                                size={60}
                                strokeColor={rateColor}
                                format={(p) => (
                                    <span style={{ fontSize: 13, fontWeight: 600, color: rateColor }}>
                                        {p}%
                                    </span>
                                )}
                            />
                        </div>
                    </Card>
                </Col>

                {/* Expected fees (selected range) vs collected */}
                <Col xs={12} sm={8} lg={6}>
                    <Tooltip title="Course fees due in the selected period on the fee plans (paid or not): installments in their due month, one-time and partial fees in the month the student registered. Inactive students, and old accounts of students whose course was completed before a course change, count only what was paid. Compared with fees collected.">
                        <Card size="small" className="border border-border text-center bg-card">
                            <Statistic
                                title={<span className="text-xs text-gray-500">Expected Fees</span>}
                                value={expectedFees}
                                precision={0}
                                prefix="₹"
                                valueStyle={{ color: SECONDARY, fontSize: 18 }}
                                formatter={(v) => Number(v).toLocaleString('en-IN')}
                            />
                            <div className="text-xs text-gray-500 mt-1">
                                Collected {fmt(collectedFees)}
                                {' · '}
                                <span style={{ color: expectedRateColor, fontWeight: 600 }}>{expectedRate}%</span>
                            </div>
                        </Card>
                    </Tooltip>
                </Col>

                {/* Projected (Upcoming Month) */}
                <Col xs={12} sm={8} lg={6}>
                    <Card size="small" className="border border-border text-center bg-card">
                        <Statistic
                            title={
                                <span className="text-xs text-gray-500">
                                    Expected ({summary?.projectedIncome?.upcomingMonthName || 'Upcoming Month'})
                                </span>
                            }
                            value={summary?.projectedIncome?.upcomingMonth || 0}
                            precision={0}
                            prefix="₹"
                            valueStyle={{ color: SECONDARY, fontSize: 18 }}
                            formatter={(v) => Number(v).toLocaleString('en-IN')}
                        />
                    </Card>
                </Col>
            </Row>

            <Divider style={{ margin: '16px 0' }} />

            {/* ──── Split by Category ──── */}
            <div className="mb-4">
                <span className="text-sm font-semibold" style={{ color: PRIMARY }}>
                    Breakdown by Category
                </span>
                <Row gutter={[12, 12]} className="mt-2">
                    {/* Course Fees */}
                    <Col xs={24} sm={12}>
                        <Card size="small" className="border border-border bg-card">
                            <div className="flex items-center gap-2 mb-2">
                                <BookOutlined style={{ color: PRIMARY }} />
                                <span className="font-medium text-sm">Course Fees</span>
                            </div>
                            <Row gutter={8}>
                                <Col span={8} className="text-center">
                                    <div className="text-xs text-gray-400">Billed</div>
                                    <div className="text-sm font-semibold" style={{ color: PRIMARY }}>
                                        {fmt(totalSplit?.fees?.totalIncome)}
                                    </div>
                                </Col>
                                <Col span={8} className="text-center">
                                    <div className="text-xs text-gray-400">Collected</div>
                                    <div className="text-sm font-semibold" style={{ color: PRIMARY }}>
                                        {fmt(totalSplit?.fees?.totalPaid)}
                                    </div>
                                </Col>
                                <Col span={8} className="text-center">
                                    <Tooltip title="Course fees due in the period and not yet collected (from fee plans)">
                                        <div className="text-xs text-gray-400">Pending</div>
                                    </Tooltip>
                                    <div
                                        className="text-sm font-semibold cursor-pointer hover:underline"
                                        style={{ color: DANGER }}
                                        onClick={() => navigate('/manager/bills?status=unpaid&type=course')}
                                    >
                                        {fmt(coursePending)}
                                    </div>
                                </Col>
                            </Row>
                        </Card>
                    </Col>

                    {/* Materials */}
                    <Col xs={24} sm={12}>
                        <Card size="small" className="border border-border bg-card">
                            <div className="flex items-center gap-2 mb-2">
                                <ToolOutlined style={{ color: SECONDARY }} />
                                <span className="font-medium text-sm">Materials</span>
                            </div>
                            <Row gutter={8}>
                                <Col span={8} className="text-center">
                                    <div className="text-xs text-gray-400">Billed</div>
                                    <div className="text-sm font-semibold" style={{ color: PRIMARY }}>
                                        {fmt(totalSplit?.materials?.totalIncome)}
                                    </div>
                                </Col>
                                <Col span={8} className="text-center">
                                    <div className="text-xs text-gray-400">Collected</div>
                                    <div className="text-sm font-semibold" style={{ color: PRIMARY }}>
                                        {fmt(totalSplit?.materials?.totalPaid)}
                                    </div>
                                </Col>
                                <Col span={8} className="text-center">
                                    <div className="text-xs text-gray-400">Pending</div>
                                    <div
                                        className="text-sm font-semibold cursor-pointer hover:underline"
                                        style={{ color: DANGER }}
                                        onClick={() => navigate('/manager/bills?status=unpaid&type=materials')}
                                    >
                                        {fmt(totalSplit?.materials?.totalUnpaid)}
                                    </div>
                                </Col>
                            </Row>
                        </Card>
                    </Col>
                </Row>
            </div>

            {/* ──── Lifetime Due ──── */}
            {(lifetimeDue.dueFees || lifetimeDue.dueMaterials) ? (
                <>
                    <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold" style={{ color: PRIMARY }}>
                            Lifetime Outstanding
                        </span>
                        <Tooltip title="Not filtered by date range. Fee Due: course fees due up to this month and not yet collected, from active students' fee plans. Materials Due: unpaid material bills.">
                            <InfoCircleOutlined className="text-gray-400 text-xs" />
                        </Tooltip>
                    </div>
                    <Row gutter={[12, 12]}>
                        <Col xs={12}>
                            <Tooltip title="View due fees">
                                <div
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card cursor-pointer hover:shadow-sm transition-shadow"
                                    onClick={() => navigate('/manager/bills?status=unpaid')}
                                >
                                    <BookOutlined style={{ color: DANGER }} />
                                    <div>
                                        <div className="text-xs text-gray-500">Fee Due (All Time)</div>
                                        <div className="font-semibold text-sm" style={{ color: DANGER }}>
                                            {fmt(lifetimeDue.dueFees)}
                                        </div>
                                    </div>
                                </div>
                            </Tooltip>
                        </Col>
                        <Col xs={12}>
                            <Tooltip title="View due material bills">
                                <div
                                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card cursor-pointer hover:shadow-sm transition-shadow"
                                    onClick={() => navigate('/manager/bills?status=unpaid&type=materials')}
                                >
                                    <ToolOutlined style={{ color: SECONDARY }} />
                                    <div>
                                        <div className="text-xs text-gray-500">Materials Due (All Time)</div>
                                        <div className="font-semibold text-sm" style={{ color: SECONDARY }}>
                                            {fmt(lifetimeDue.dueMaterials)}
                                        </div>
                                    </div>
                                </div>
                            </Tooltip>
                        </Col>
                    </Row>
                </>
            ) : null}

        </Card>
    );
}

export default FinancialSummary;
