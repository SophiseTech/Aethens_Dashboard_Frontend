import { useState, useEffect } from "react";
import {
  Drawer,
  Card,
  Avatar,
  Typography,
  Row,
  Col,
  Divider,
  Button,
  Tag,
  Modal,
  Form,
  DatePicker,
  Input,
  message,
} from "antd";
import {
  UserOutlined,
  PhoneOutlined,
  EditOutlined,
  CalendarOutlined,
  DeleteOutlined,
  WhatsAppOutlined,
} from "@ant-design/icons";
import { formatDate, formatTime } from "@utils/helper";
import { MESSAGE_STATUS_COLORS } from "@utils/whatsappMessageStatus";
import enquiryStore from "@stores/EnquiryStore";
import { useStore } from "zustand";
import EditEnquiryModal from "./EditEnquiryModal";
import { ENQUIRY_ENROLL_MODES as ENROLL_MODES } from "@utils/constants";
import CloseEnquiryModal from './CloseEnquiryModal';
import { age_categories } from "@utils/constants";
import BranchTransferCard from "@pages/Enquiries/Component/BranchTranserCard";
import EnquiryDemoBookModal from "@pages/Enquiries/Component/EnquiryDemoBookModal";
import EnquiryDemoRescheduleModal from "@pages/Enquiries/Component/EnquiryDemoRescheduleModal";
import permissions from "@utils/permissions";
import useCan from "@hooks/useCan";
import userStore from "@stores/UserStore";
import ReopenEnquiryModal from "./ReopenEnquiryModal";
import AddStudent from "@pages/Students/Component/AddStudent";
import EnquiryWhatsAppHistoryModal from "@pages/WhatsAppInbox/components/EnquiryWhatsAppHistoryModal";
import dayjs from "dayjs";
const { Title, Text } = Typography;
const { TextArea } = Input;

// Shown to the user who transferred the enquiry when a demo could not move to the new center
const showDemoTransferResult = (transfer) => {
  if (!transfer?.cancelled?.length) return;
  const when = transfer.cancelled
    .map((c) => dayjs(c.scheduledAt).format("DD MMM YYYY, hh:mm A"))
    .join(", ");
  Modal.warning({
    title: "Demo cancelled on transfer",
    content: `The demo on ${when} could not move because ${transfer.targetCenter} has no free seats in that session on that date. The enquiry is now at ${transfer.targetCenter}. Please rebook the demo there.`,
  });
};

const EnquiryDetailsDrawer = ({ enquiry, visible, onClose, parentPage, fetchEnquiries }) => {
  const { user } = useStore(userStore);
  const { can } = useCan();
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isBookSlotModalVisible, setIsBookSlotModalVisible] = useState(false);
  const [isCloseModalVisible, setIsCloseModalVisible] = useState(false);
  const [isReopenModalVisible, setIsReopenModalVisible] = useState(false);
  const [isFollowUpVisible, setFollowUpVisible] = useState(false);
  const [isReschduleSlot, setReschduleSlot] = useState(false);
  const [isEnrolled, setEnrolled] = useState(false);
  const [isWhatsAppHistoryVisible, setWhatsAppHistoryVisible] = useState(false);
  // Hidden inside the inbox itself, where the chat is already on screen.
  const canViewWhatsAppHistory =
    parentPage !== "whatsappInbox" && permissions.whatsappInbox.view.includes(user?.role);

  const {
    editEnquiry,
    getEnquiries,
    markDemoCompleted,
    bookDemoSlot,
    addfollowUpDate,
    rescheduleSlot,
  } = useStore(enquiryStore);
  const [form] = Form.useForm();

  const isClosed = (enquiry?.stage === 'Closed' || enquiry?.state === 'Closed');
  const isReopened = enquiry?.stageHistory?.find(hist => hist.from === 'Closed' && hist.to === 'New')

  const handleEditClick = () => setIsEditModalVisible(true);
  const handleCloseClick = () => setIsCloseModalVisible(true);

  // Enrolling creates the student through the Add Student modal, which links the enquiry
  const openEnrollment = () => {
    if (!permissions.student.add.includes(user?.role)) {
      message.error("You don't have permission to enroll students");
      return false;
    }
    setEnrolled(true);
    return true;
  };

  const handleEnrolled = async () => {
    setEnrolled(false);
    await fetchEnquiries?.();
    onClose();
  };

  const handleSave = async (values) => {
    const movingToEnrolled = values.stage === "Enrolled" && enquiry?.stage !== "Enrolled";
    const { enrollMode, enrollmentCourseId, ...formValues } = values;
    const updateData = {
      ...formValues,
      selectedCourses: values.selectedCourses,
    };
    if (movingToEnrolled && enrollMode === ENROLL_MODES.WITHOUT_REGISTRATION) {
      // Stage changes right away; the server appends the "manually updated" remark
      updateData.enrollWithoutRegistration = true;
      if (enrollmentCourseId) updateData.enrollmentCourseId = enrollmentCourseId;
    } else if (movingToEnrolled) {
      // Save the other edits now; the stage changes once the student is enrolled
      delete updateData.stage;
      const savedBeforeEnroll = await editEnquiry(enquiry._id, updateData);
      showDemoTransferResult(savedBeforeEnroll?.demoTransfer);
      setIsEditModalVisible(false);
      openEnrollment();
      return;
    }
    const saved = await editEnquiry(enquiry._id, updateData);
    showDemoTransferResult(saved?.demoTransfer);
    // await getEnquiries(10, 1);
    await fetchEnquiries()
    setIsEditModalVisible(false);
    onClose();
  };

  // Book Demo Slot Submit
  const handleBookSlot = async () => {
    form.validateFields().then(async (values) => {
      const updateData = {
        scheduledAt: values.scheduledAt.toISOString(),
        notes: values.notes,
      };
      await bookDemoSlot(enquiry._id, updateData);
      setIsBookSlotModalVisible(false);
      // await getEnquiries(10, 1);
      await fetchEnquiries()
      onClose();
    });
  };

  //Change Follow Up Date
  const handleFollowUp = async () => {
    form.validateFields().then(async (values) => {
      const updatedData = {
        followUpDate: values.followUpDate.toISOString(),
        remarks: values.remarks,
        reason: values.reason
      };
      await addfollowUpDate(enquiry._id, updatedData);
      setFollowUpVisible(false);
      // await getEnquiries(10, 1);
      await fetchEnquiries()
      onClose();
    })
  }

  // Reschedule Slot
  const handleRescheduleSlot = async () => {
    form.validateFields().then(async (values) => {
      const updatedData = {
        scheduledAt: values.scheduledAt.toISOString(),
        remarks: values.remarks,
        reason: values.reason
      };
      await rescheduleSlot(enquiry._id, updatedData);
      setReschduleSlot(false);
      // await getEnquiries(10, 1);
      await fetchEnquiries()
      onClose();
    })
  }

  const handleMarkCompleted = async () => {
    await markDemoCompleted(enquiry._id, enquiry?.demoSlot?.notes || "");
    // await getEnquiries(10, 1);
    await fetchEnquiries()
    onClose();
  };

  return (
    <>
      <Drawer
        title="Enquiry Details"
        placement="right"
        open={visible}
        onClose={onClose}
        width={420}
        headerStyle={{ background: "#f0f2f5" }}
        bodyStyle={{ padding: 20 }}
        extra={
          parentPage === "enquiryList" && !isClosed ? (
            <div className="flex gap-2">
              {can("enquiry:edit") ? <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={handleEditClick}
              >
                Edit
              </Button> : null}
              {can("enquiry:edit") ? <Button
                variant="solid"
                color="danger"
                icon={<DeleteOutlined />}
                onClick={handleCloseClick}
              >
                Close
              </Button> : null}
            </div>
          ) : null
        }
      >
        {/* Header */}
        <Card bordered={false}>
          <Row align="middle" gutter={16}>
            <Col>
              <Avatar
                size={64}
                icon={<UserOutlined />}
                style={{ backgroundColor: "#87d068" }}
              />
            </Col>
            <Col>
              <Title level={4} style={{ marginBottom: 0 }} className="flex items-center">
                {enquiry?.name}
                {enquiry?.isTransferred ? (<Tag style={{ marginLeft: 8 }} color="blue">Transferred</Tag>) : null}
                {enquiry?.isUnfollowed ? (<Tag style={{ marginLeft: 8 }} color="red">Not followed up</Tag>) : null}
              </Title>
              <Text>Enquiry No: {enquiry?.enquiryNumber}</Text><br />
              <Text>{age_categories.find(item => item.value == enquiry?.ageCategory)?.label}</Text>
            </Col>
            <Col>
              {isReopened && <Tag color="green">Re Opened</Tag>}
            </Col>
          </Row>
        </Card>

        <Divider />

        {/* Basic Information */}
        <Card bordered={false}>
          <Title level={5}>Basic Information</Title>
          <Row gutter={[16, 12]}>
            <Col span={24}>
              <Text strong>
                <PhoneOutlined /> Phone:
              </Text>{" "}
              <Text>{enquiry?.phoneNumber || "N/A"}</Text>
              {canViewWhatsAppHistory && enquiry?.phoneNumber ? (
                <Button
                  size="small"
                  type="link"
                  icon={<WhatsAppOutlined />}
                  onClick={() => setWhatsAppHistoryVisible(true)}
                >
                  WhatsApp history
                </Button>
              ) : null}
            </Col>

            <Col span={24}>
              <Text strong>
                Place:
              </Text>{" "}
              <Text>{enquiry?.place || "N/A"}</Text>
            </Col>

            <Col span={24}>
              <Text strong>Found Us By:</Text> <Text>{enquiry?.foundUsBy}</Text>
            </Col>
            <Col span={24}>
              <Text strong>Mode:</Text> <Text>{enquiry?.modeOfEnquiry}</Text>
            </Col>
            <Col span={24}>
              <Text strong>Class Preference:</Text> <Text>{enquiry?.classPreference || "N/A"}</Text>
            </Col>

            <Col span={24}>
              <Text strong>Status:</Text>{" "}
              <Tag color="blue">{enquiry?.stage}</Tag>
            </Col>

            <Col span={24}>
              <Text strong>
                <CalendarOutlined /> Created:
              </Text>{" "}
              <Text>{formatDate(enquiry?.createdAt)}</Text>
            </Col>
          </Row>
        </Card>


        {/* Courses */}
        {enquiry?.selectedCourses?.length > 0 ? (
          <>
            <Divider />

            <Card bordered={false}>
              <Title level={5}>Courses Interested</Title>
              {enquiry?.selectedCourses?.map((c) => (
                <Tag key={c._id} color="purple" style={{ marginBottom: 6 }}>
                  {c.course_name}
                </Tag>
              ))}
            </Card>
          </>
        ) : null}

        <Divider />

        {/* Enrolled Student Details */}
        {enquiry?.stage === "Enrolled" ? (
          <>
            <Card>
              <Title level={5}>Enrolled Details</Title>
              <Text strong>Enrolled Course : </Text>{" "} <Text>{enquiry?.enrollmentCourse}</Text>
              <br />
              <Text strong>Enrolled Date : </Text>{" "}
              <Text>{(formatDate(enquiry?.enrollmentDate))}</Text>
              {enquiry?.student_id ? (
                <>
                  <br />
                  <Text strong>Student : </Text>{" "}
                  <Text>{enquiry.student_id.username} ({enquiry.student_id.email})</Text>
                </>
              ) : null}
            </Card>
          </>
        ) : null}

        {/* Demo Slot */}
        {enquiry?.demoSlot && enquiry?.stage === "Demo" ? (
          <>
            {enquiry.demoSlotHistory?.length > 0 ? (
              <Card bordered={false}>
                <Title level={5}>Demo Slot</Title>
                <Text strong>Scheduled At:</Text>{" "}
                <Text>{formatDate(enquiry?.demoSlot?.scheduledAt)}, {formatTime(enquiry?.demoSlot?.scheduledAt)}</Text>
                <br />
                <Text strong>Status:</Text>{" "}
                <Tag color="cyan">{enquiry?.demoSlot?.status}</Tag>
                <br />
                {enquiry?.demoSlot?.confirmationMessage ? (
                  <>
                    <Text strong>Confirmation Message:</Text>{" "}
                    <Tag color={MESSAGE_STATUS_COLORS[enquiry.demoSlot.confirmationMessage.status]}>
                      {enquiry.demoSlot.confirmationMessage.status}
                    </Tag>
                    {enquiry.demoSlot.confirmationMessage.status === "failed" &&
                    enquiry.demoSlot.confirmationMessage.errorMessage ? (
                      <Text type="danger"> ({enquiry.demoSlot.confirmationMessage.errorMessage})</Text>
                    ) : null}
                    <br />
                  </>
                ) : null}
                {
                  enquiry?.demoSlot?.notes ? (
                    <>
                      <Text strong>Notes:</Text>{" "}
                      <Text>{enquiry?.demoSlot?.notes}</Text>
                    </>
                  ) : null
                }
                <br />
                {enquiry?.demoSlotHistory?.length > 1 ? (
                  <div className="mt-2">
                    <Text strong>
                      History
                    </Text>
                    {enquiry?.demoSlotHistory?.slice(0, -1).map((item, index) => (
                      <Card key={item._id || index} className="mb-2">
                        <Text strong>Date : {formatDate(item?.scheduledAt)}, {formatTime(item?.scheduledAt)}</Text>
                        {item?.reason ? (<>
                          <Text strong>Reason:</Text>{" "}
                          <Text>{item?.reason || "-"}</Text>
                          <br />
                        </>) : null}
                        {item?.remarks ? (<>
                          <br />
                          <Text strong>Remarks:</Text>{" "}
                          <Text>{item?.remarks || "-"}</Text>
                        </>) : null}
                      </Card>
                    ))}
                  </div>
                ) : null}
              </Card>
            ) : null}
          </>
        ) : null}

        {/* Follow Up Details for new state */}
        {parentPage === "enquiryList" && (enquiry?.stage === "New" || enquiry?.stage === "Demo") ? (
          <>
            {enquiry?.followUpHistory?.length > 0 ? (
              <Card>
                <Title level={5}>Follow Up's</Title>

                {enquiry?.followUpDate ? (
                  <>
                    <Text strong>Next Follow Up Date : </Text>
                    <Text>{formatDate(enquiry.followUpDate)}</Text>
                    <br />
                  </>
                ) : null}

                {enquiry?.followUpRemarks ? (
                  <>
                    <Text strong>Remarks:</Text>{" "}
                    <Text>{enquiry.followUpRemarks}</Text>
                    <br />
                  </>
                ) : null}

                {enquiry?.followUpHistory.map((item, index) => (
                  <Card key={item._id || index} className="mb-2">
                    <Title level={5}>
                      Date :{" "}
                      {item?.followUpDate ? formatDate(item.followUpDate) : "-"}
                    </Title>
                    <Text strong>Remarks:</Text>{" "}
                    <Text>{item?.remarks || "-"}</Text>
                    <br />
                    <Text strong>Reason:</Text>{" "}
                    <Text>{item?.reason || "-"}</Text>
                  </Card>
                ))}
              </Card>
            ) : null}
          </>
        ) : null}

        {enquiry?.centerTransfers?.length > 0 ? (
          <>
            <Divider />

            <BranchTransferCard
              formatDate={formatDate}
              transfers={enquiry?.centerTransfers}
            />
          </>
        ) : null}


        {enquiry?.remarks ? (
          <>
            <Divider />
            <Card className="mb-2">
              <Title level={5}>Remarks</Title>
              <Text>{enquiry?.remarks}</Text>
            </Card>
          </>) : null}

        <Divider />

        {/* Action Buttons Based on Parent Page */}
        {/* Case where enquiry is in new and not changed to demo */}
        {parentPage === "enquiryList" ? (
          <div className="flex gap-2 items-center mb-2">
            {(enquiry?.stage === "New" || enquiry?.stage === "Demo") &&
              can("enquiry:followup") ? <Button
                variant="filled"
                color="orange"
                onClick={() => setFollowUpVisible(true)}
              >
              Change Follow Up Date
            </Button> : null
            }
            {enquiry?.stage === "New" &&
              can("enquiry:demo") ? <Button
                type="primary"
                onClick={() => setIsBookSlotModalVisible(true)}
              >
              Book Demo Slot
            </Button> : null
            }
          </div>
        ) : null}

        {/* case where item is in demo state */}
        {(parentPage === "slotlist" || parentPage === "enquiryList") &&
          enquiry?.stage === "Demo" &&
          enquiry?.demoSlot?.status !== "Completed" ? (
          <div className="flex gap-2 items-center">
            {can("enquiry:demo") ? <Button type="primary" onClick={() => setReschduleSlot(true)}>
              Reschedule Slot
            </Button> : null}
            {can("enquiry:demo") ? <Button type="primary" danger onClick={handleMarkCompleted}>
              Mark As Completed
            </Button> : null}
          </div>
        ) : null}

        {/* case where demo is completed */}
        {(parentPage === "slotlist" || parentPage === "enquiryList") &&
          enquiry?.stage === "Demo" &&
          enquiry?.demoSlot?.status === "Completed" &&
          can("enquiry:enroll") ? <Button type="primary" block onClick={openEnrollment}>
          Enroll Student
        </Button> : null
        }
        {(parentPage === 'enquiryList' && enquiry?.stage === 'Closed' && can("enquiry:edit")) &&
          <Button type="primary" onClick={() => setIsReopenModalVisible(true)}>
            Re-Open Enquiry
          </Button>
        }
      </Drawer>

      <EnquiryWhatsAppHistoryModal
        enquiryId={enquiry?._id}
        open={isWhatsAppHistoryVisible}
        onClose={() => setWhatsAppHistoryVisible(false)}
      />

      {/* Edit Modal */}
      <EditEnquiryModal
        enquiry={enquiry}
        visible={isEditModalVisible}
        onCancel={() => setIsEditModalVisible(false)}
        onSave={handleSave}
      />

      {/* Follow Up Date Modal */}
      <Modal
        title="Change Follow Up Date"
        open={isFollowUpVisible}
        onCancel={() => setFollowUpVisible(false)}
        onOk={handleFollowUp}
        okText="Confirm"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="followUpDate"
            label="Postpond Date & Time"
            rules={[{ required: true }]}
          >
            <DatePicker showTime className="w-full" />
          </Form.Item>

          <Form.Item name="reason" label="Reason" rules={[{ required: true }]}>
            <TextArea rows={3} placeholder="Reason to postpond" />
          </Form.Item>

          <Form.Item name="remarks" label="Remarks">
            <TextArea rows={3} placeholder="Extra notes if any" />
          </Form.Item>
        </Form>
      </Modal>

      <EnquiryDemoRescheduleModal
        isRescheduleSlotModalVisible={isReschduleSlot}
        setIsRescheduleSlotModalVisible={setReschduleSlot}
        enquiry={enquiry}
      />

      {/* Enroll: direct Add Student flow, linked to this enquiry */}
      <AddStudent
        open={isEnrolled}
        onClose={() => setEnrolled(false)}
        enquiry={enquiry}
        onEnrolled={handleEnrolled}
      />

      {/* Book Demo Slot Modal */}
      <EnquiryDemoBookModal
        isBookSlotModalVisible={isBookSlotModalVisible}
        setIsBookSlotModalVisible={setIsBookSlotModalVisible}
        enquiry={enquiry}
      // form={form}
      // handleBookSlot={handleBookSlot}
      />

      {/* Close Enquiry Modal */}
      <CloseEnquiryModal
        visible={isCloseModalVisible}
        onCancel={() => {
          setIsCloseModalVisible(false);
          onClose();
        }}
        enquiry={enquiry}
      />

      <ReopenEnquiryModal
        visible={isReopenModalVisible}
        onCancel={() => {
          setIsReopenModalVisible(false);
          onClose();
        }}
        enquiry={enquiry}
      />


    </>
  );
};

export default EnquiryDetailsDrawer;
