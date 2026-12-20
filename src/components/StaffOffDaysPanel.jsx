import { Button, Card, DatePicker, Flex, Select, Spin, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import PropTypes from "prop-types";
import useStaffOffDays, { OFF_DAYS_PER_WEEK } from "@hooks/useStaffOffDays";

const { Text } = Typography;

const WEEKDAY_OPTIONS = [
    { value: 0, label: "Sunday" },
    { value: 1, label: "Monday" },
    { value: 2, label: "Tuesday" },
    { value: 3, label: "Wednesday" },
    { value: 4, label: "Thursday" },
    { value: 5, label: "Friday" },
    { value: 6, label: "Saturday" },
];
const DAY_LABEL = Object.fromEntries(WEEKDAY_OPTIONS.map((d) => [d.value, d.label]));

/** Default off days and per-week exceptions for one staff member. */
const StaffOffDaysPanel = ({ staffId }) => {
    const {
        canManage,
        loading,
        saving,
        month,
        setMonth,
        weeks,
        defaults,
        defaultValue,
        canSubmitDefault,
        onDefaultChange,
        submitDefault,
        showDefaultSave,
        onWeekChange,
        weekValue,
    } = useStaffOffDays(staffId);

    const columns = [
        {
            title: "Week",
            key: "week",
            render: (_, week) => {
                const start = dayjs(week.weekStart);
                return `${start.format("D MMM")} – ${start.add(6, "day").format("D MMM YYYY")}`;
            },
        },
        {
            title: "Off days",
            key: "offDays",
            render: (_, week) => (
                <Select
                    mode="multiple"
                    allowClear
                    size="small"
                    style={{ minWidth: 220 }}
                    value={weekValue(week)}
                    options={WEEKDAY_OPTIONS}
                    optionFilterProp="label"
                    disabled={!canManage || week.locked || saving}
                    onChange={(picked) => onWeekChange(week, picked)}
                    placeholder="Default days"
                />
            ),
        },
        {
            title: "Status",
            key: "status",
            render: (_, week) => {
                if (week.locked) return <Tag>Locked (payslip generated)</Tag>;
                if (week.isException) return <Tag color="blue">Custom</Tag>;
                return <Tag>Default</Tag>;
            },
        },
    ];

    return (
        <Card
            size="small"
            title="Weekly off days"
            extra={
                <DatePicker
                    picker="month"
                    allowClear={false}
                    value={dayjs(`${month}-01`)}
                    onChange={(d) => d && setMonth(d.format("YYYY-MM"))}
                />
            }
            style={{ marginTop: 16 }}
        >
            <Spin spinning={loading}>
                <Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
                    Each staff member gets {OFF_DAYS_PER_WEEK} off days a week. Off days show as Off in the calendar and need no swipe.
                    Changing a week applies only to that week.
                </Text>

                <Text strong>Default off days</Text>
                <Flex gap={8} align="center" wrap="wrap" style={{ margin: "8px 0 16px" }}>
                    <Select
                        mode="multiple"
                        style={{ minWidth: 260 }}
                        value={defaultValue}
                        options={WEEKDAY_OPTIONS}
                        optionFilterProp="label"
                        disabled={!canManage}
                        onChange={onDefaultChange}
                        placeholder="Pick two days"
                    />
                    {showDefaultSave && (
                        <Button type="primary" onClick={submitDefault} disabled={!canSubmitDefault}>
                            Save default
                        </Button>
                    )}
                    {!defaults.length && !showDefaultSave && <Tag color="orange">Not set yet</Tag>}
                </Flex>

                <Table size="small" rowKey="weekStart" columns={columns} dataSource={weeks} pagination={false} />
                {defaults.length === OFF_DAYS_PER_WEEK && (
                    <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
                        Default: {defaults.map((d) => DAY_LABEL[d]).join(" and ")}
                    </Text>
                )}
            </Spin>
        </Card>
    );
};

StaffOffDaysPanel.propTypes = {
    staffId: PropTypes.string,
};

export default StaffOffDaysPanel;
