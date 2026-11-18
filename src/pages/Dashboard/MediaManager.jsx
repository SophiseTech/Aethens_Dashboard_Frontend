import EnrolledStudentsCard from "@pages/Dashboard/ManagerWidgets/EnrolledStudentsCard";
import useDashboardDateRange from "@hooks/useDashboardDateRange";
import userStore from "@stores/UserStore";
import { Col, DatePicker, Flex, Row } from "antd";
import { useEffect } from "react";
import { useStore } from "zustand";

// Media managers have no center, so the count covers all centers.
function MediaManager() {
  const { dateRange, pickerValue, handleDateChange } = useDashboardDateRange();
  const { getSummary } = useStore(userStore);

  useEffect(() => {
    const { firstDay, lastDay } = dateRange;
    getSummary({
      query: {
        role: "student",
        center_id: "all",
        createdAt: {
          $gte: firstDay,
          $lte: lastDay,
        },
      },
      range: "day",
    });
  }, [dateRange]);

  return (
    <Flex vertical gap={20}>
      <DatePicker.RangePicker
        value={pickerValue}
        onChange={handleDateChange}
        className="w-full tablet:w-2/3 lg:w-1/2 border-primary text-primary"
      />
      <Row gutter={[20, 20]}>
        <Col xs={12} sm={8} lg={6}>
          <EnrolledStudentsCard />
        </Col>
      </Row>
    </Flex>
  );
}

export default MediaManager;
