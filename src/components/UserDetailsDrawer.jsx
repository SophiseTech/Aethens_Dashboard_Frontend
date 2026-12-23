import { useState, useEffect, useMemo } from "react";
import useStatusHistory from "@hooks/useStatusHistory";
import {
  Drawer,
  Card,
  Avatar,
  Typography,
  Row,
  Col,
  Divider,
  Button,
  Flex,
  Timeline,
  InputNumber,
  Switch,
  Tag,
} from "antd";
import {
  UserOutlined,
  MailOutlined,
  IdcardOutlined,
  CalendarOutlined,
  EditOutlined,
  PhoneOutlined,
  SwapRightOutlined,
  EnvironmentOutlined,
  LoadingOutlined,
  ReloadOutlined,
  WhatsAppOutlined,
} from "@ant-design/icons";
import { formatDate, calculateAge } from "@utils/helper"; // Your date formatting utility
import CustomImageUploadWithCrop from "@components/form/CustomImageUploadWithCrop"; // Added import
import EditUserModal from "./EditUserModal"; // Import the new EditUserModal component
import studentStore from "@stores/StudentStore";
import { useStore } from "zustand";
import { ROLES, STUDENT_DEACTIVATION_REASONS } from "@utils/constants";
import DrawerActionButtons from "@components/DrawerActionButtons";
import userStore from "@stores/UserStore";
import PropTypes from "prop-types";
import permissions from "@utils/permissions";
import useStudentWhatsAppChat from "@hooks/useStudentWhatsAppChat";

const { Title, Text } = Typography;

const UserDetailsDrawer = ({
  user = {},
  visible = false,
  onClose = () => { },
  isStudentDetail = false,
  isDiploma = false,
}) => {
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const { editUser } = useStore(studentStore);
  const { user: loggedinUser } = useStore(userStore);
  const [profileImageLoading, setProfileImageLoading] = useState(false);
  const { openChat: openWhatsAppChat, loading: whatsAppChatLoading } = useStudentWhatsAppChat(user?._id);
  // Student-detail views (student lists) pass student records that may not carry `role`;
  // the server still rejects anyone who is not a student.
  const canOpenWhatsAppChat =
    (isStudentDetail || user?.role === ROLES.STUDENT) &&
    permissions.whatsappInbox.view.includes(loggedinUser?.role);

  const storeStudent = useStore(studentStore, (state) =>
    state.students?.find((s) => s._id === user?._id) ||
    state.searchResults?.find((s) => s._id === user?._id) ||
    (state.activeStudent?._id === user?._id ? state.activeStudent : null)
  );
  const currentUser = storeStudent ? { ...user, ...storeStudent } : user;

  const [limits, setLimits] = useState({
    rescheduleLimit: user?.details_id?.rescheduleLimit ?? 4,
    additionalLimit: user?.details_id?.additionalLimit ?? 2,
  });

  useEffect(() => {
    setLimits({
      rescheduleLimit: user?.details_id?.rescheduleLimit ?? 4,
      additionalLimit: user?.details_id?.additionalLimit ?? 2,
    });
  }, [user]);

  // Deactivation history: loaded only where it's shown (staff viewing a short-term student)
  const showsSidePanel = isStudentDetail && !isDiploma && [ROLES.MANAGER, ROLES.OPERATIONS_MANAGER, ROLES.ADMIN].includes(loggedinUser.role);
  const { history: statusHistory, loading: statusHistoryLoading } = useStatusHistory(user?._id, {
    enabled: visible && showsSidePanel,
    refreshKey,
    status: currentUser?.status,
  });
  const statusTimeline = useMemo(() => {
    const reasonLabel = (entry) => entry.reason === "other"
      ? entry.reasonOther
      : STUDENT_DEACTIVATION_REASONS.find((r) => r.value === entry.reason)?.label || entry.reason;
    const items = statusHistory.map((entry) => {
      const by = entry.performedBy?.username || "Not recorded";
      if (entry.action === "activated") {
        return {
          color: "green",
          children: (
            <div style={{ fontSize: 12 }}>
              <Text strong>Activated</Text> · {formatDate(entry.date)}
              <div><Text type="secondary">By:</Text> {by}</div>
            </div>
          ),
        };
      }
      return {
        color: "red",
        children: (
          <div style={{ fontSize: 12 }}>
            <Text strong>Deactivated</Text> · {formatDate(entry.effectiveDate || entry.date)}
            <div><Text type="secondary">By:</Text> {by}</div>
            {entry.reason && <div><Text type="secondary">Reason:</Text> {reasonLabel(entry)}</div>}
            <div>
              <Text type="secondary">ID card returned:</Text> {entry.cardReturned ? "Yes" : "No"}
            </div>
            {entry.closedPendingFeeBills && (
              <div>
                <Text type="secondary">Pending course bills closed:</Text> {entry.cancelledFeeBills || 0}
              </div>
            )}
          </div>
        ),
      };
    });
    // Deactivated before this history existed: show what the record still has
    if (!items.length && currentUser?.status !== "active" && currentUser?.deactivated_at) {
      items.push({
        color: "red",
        children: (
          <div style={{ fontSize: 12 }}>
            <Text strong>Deactivated</Text> · {formatDate(currentUser.deactivated_at)}
            <div><Text type="secondary">By:</Text> Not recorded</div>
          </div>
        ),
      });
    }
    return items;
  }, [statusHistory, currentUser?.status, currentUser?.deactivated_at]);

  const handleLimitChange = (field, value) => {
    setLimits(prev => ({ ...prev, [field]: value }));
  };

  const handleLimitBlur = async (field) => {
    if (limits[field] !== user?.details_id?.[field]) {
      await editUser(user._id, { [field]: limits[field] });
    }
  };

  const handleAllowAdditionalChange = async (checked) => {
    await editUser(user._id, { allow_additional_session_request: checked });
  };

  // Open the edit modal
  const handleEditClick = () => {
    setIsEditModalVisible(true);
  };
  // Handle saving edited user details
  const handleSave = async (values) => {
    console.log("Updated Values:", values);
    // Add your API call or logic to update user details here
    await editUser(user._id, values);
    setIsEditModalVisible(false); // Close the modal
    // message.success('User details updated successfully!');
  };

  const handleProfileImageUpload = async (newImageUrl) => {
    if (newImageUrl && user?._id) {
      await editUser(user._id, { profile_img: newImageUrl });
      window.location.reload();
    }
  };
  return (
    <>
      <Drawer
        title="User Details"
        placement="right"
        onClose={onClose}
        open={visible}
        width={isStudentDetail && !isDiploma && [ROLES.MANAGER, ROLES.ADMIN, ROLES.OPERATIONS_MANAGER].includes(loggedinUser.role) ? 750 : 500}
        closable={true}
        styles={{
          header: {
            background: "#f0f2f5",
            borderBottom: "1px solid #e8e8e8",
          },
          body: {
            padding: "20px"
          }
        }}
        extra={
          <Flex gap={8}>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => setRefreshKey((k) => k + 1)}
            />
            {(!isStudentDetail || loggedinUser.role !== ROLES.FACULTY) &&
              permissions.student.edit.includes(loggedinUser.role) && (
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={handleEditClick}
                >
                  Edit
                </Button>
              )}
          </Flex>
        }
      >
        <Row gutter={24}>
          {isStudentDetail && !isDiploma && [ROLES.MANAGER, ROLES.OPERATIONS_MANAGER, ROLES.ADMIN].includes(loggedinUser.role) && (
            <Col span={10}>
              <Card bordered={false} style={{ boxShadow: "none", background: "transparent" }}>
                <Title level={5} style={{ marginBottom: "16px" }}>Limits</Title>
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Flex justify="space-between" align="center">
                      <Text strong>Reschedule Limit (Monthly):</Text>
                      <InputNumber
                        min={0}
                        value={limits.rescheduleLimit}
                        onChange={(val) => handleLimitChange('rescheduleLimit', val)}
                        onBlur={() => handleLimitBlur('rescheduleLimit')}
                        onPressEnter={() => handleLimitBlur('rescheduleLimit')}
                      />
                    </Flex>
                    {(user?.remainingReschedules !== undefined || user?.details_id?.remainingReschedules !== undefined) && (
                      <div style={{ textAlign: 'right', marginTop: '4px' }}>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          Remaining: <Text strong style={{ color: '#52c41a' }}>{user.remainingReschedules ?? user.details_id.remainingReschedules}</Text>
                        </Text>
                      </div>
                    )}
                  </Col>
                  <Col span={24}>
                    <Flex justify="space-between" align="center">
                      <Text strong>Additional Limit (Weekly):</Text>
                      <InputNumber
                        min={0}
                        value={limits.additionalLimit}
                        onChange={(val) => handleLimitChange('additionalLimit', val)}
                        onBlur={() => handleLimitBlur('additionalLimit')}
                        onPressEnter={() => handleLimitBlur('additionalLimit')}
                      />
                    </Flex>
                    {(user?.remainingAdditionalRequests !== undefined || user?.details_id?.remainingAdditionalRequests !== undefined) && (
                      <div style={{ textAlign: 'right', marginTop: '4px' }}>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          Remaining: <Text strong style={{ color: '#52c41a' }}>{user.remainingAdditionalRequests ?? user.details_id.remainingAdditionalRequests}</Text>
                        </Text>
                      </div>
                    )}
                  </Col>
                  <Col span={24}>
                    <Flex justify="space-between" align="center">
                      <Text strong>Allow Additional Sessions:</Text>
                      <Switch
                        checked={user?.allow_additional_session_request !== false}
                        onChange={handleAllowAdditionalChange}
                      />
                    </Flex>
                  </Col>
                </Row>
              </Card>
              {user?.details_id?.gst?.gstEnabled && (
                <Card bordered={false} style={{ boxShadow: "none", background: "transparent", marginTop: 8 }}>
                  <Title level={5} style={{ marginBottom: "16px" }}>
                    GST Details
                    <Tag color="green" style={{ marginLeft: 8, fontSize: 10, verticalAlign: 'middle' }}>Enabled</Tag>
                  </Title>
                  <Row gutter={[16, 12]}>
                    {user.details_id.gst.gstin && (
                      <Col span={24}>
                        <Text type="secondary" style={{ fontSize: 11 }}>GSTIN</Text>
                        <div><Text strong copyable style={{ fontSize: 13 }}>{user.details_id.gst.gstin}</Text></div>
                      </Col>
                    )}
                    {user.details_id.gst.legalName && (
                      <Col span={24}>
                        <Text type="secondary" style={{ fontSize: 11 }}>Legal / Company Name</Text>
                        <div><Text style={{ fontSize: 13 }}>{user.details_id.gst.legalName}</Text></div>
                      </Col>
                    )}
                    {user.details_id.gst.address && (
                      <Col span={24}>
                        <Text type="secondary" style={{ fontSize: 11 }}>GST Billing Address</Text>
                        <div><Text style={{ fontSize: 13 }}>{user.details_id.gst.address}</Text></div>
                      </Col>
                    )}
                  </Row>
                </Card>
              )}
              <Card bordered={false} style={{ boxShadow: "none", background: "transparent", marginTop: 8 }}>
                <Title level={5} style={{ marginBottom: "16px" }}>Deactivation History</Title>
                {statusHistoryLoading ? (
                  <LoadingOutlined />
                ) : statusTimeline.length ? (
                  <Timeline items={statusTimeline} />
                ) : (
                  <Text type="secondary" style={{ fontSize: 12 }}>Never deactivated</Text>
                )}
              </Card>
            </Col>
          )}
          <Col span={isStudentDetail && !isDiploma && [ROLES.MANAGER, ROLES.ADMIN, ROLES.OPERATIONS_MANAGER].includes(loggedinUser.role) ? 14 : 24}>
            <div key={refreshKey}>
              <Card
                bordered={false}
                style={{ boxShadow: "none", background: "transparent" }}
              >
                <Row align="middle" gutter={16}>
                  <Col>
                    {user?._id === loggedinUser?._id ? (
                      <div className='relative w-fit group'>
                        <CustomImageUploadWithCrop
                          name="profile_img"
                          customUploadButton={<EditOutlined className='text-xl transition-all group-hover:text-white' />}
                          showUploadList={false}
                          listType='text'
                          cropImage
                          squareCrop
                          className="flex absolute inset-0 z-10 justify-center items-center rounded-full opacity-0 transition-colors cursor-pointer hover:bg-black/50 hover:text-white group-hover:opacity-100"
                          path={`uploads/profile_img/${user?._id}`}
                          form={{ setFieldValue: (name, value) => handleProfileImageUpload(value) }}
                          loading={profileImageLoading}
                          setLoading={setProfileImageLoading}
                        />
                        <Avatar
                          size={64}
                          src={user?.profile_img}
                          icon={profileImageLoading ? <LoadingOutlined /> : <UserOutlined />}
                          style={{ backgroundColor: "#87d068" }}
                        />
                      </div>
                    ) : (
                      <Avatar
                        size={64}
                        src={user?.profile_img}
                        icon={<UserOutlined />}
                        style={{ backgroundColor: "#87d068" }}
                      />
                    )}
                  </Col>
                  <Col>
                    <Flex align="center" gap={8} wrap="wrap">
                      <Title level={4} style={{ marginBottom: 0 }}>
                        {currentUser?.username}
                      </Title>
                      {(currentUser?.isCourseCompleted || currentUser?.enrollmentStatus === "completed") && (
                        <Tag color="green">Completed</Tag>
                      )}
                      {currentUser?.details_id?.isReferral && (
                        <Tag color="purple">Referral</Tag>
                      )}
                    </Flex>
                    {(!isStudentDetail ||
                      loggedinUser.role === ROLES.MANAGER ||
                      loggedinUser.role === ROLES.STUDENT) && (
                        <Text type="secondary">{currentUser?.email}</Text>
                      )}
                  </Col>
                </Row>
              </Card>

              <Divider style={{ margin: "16px 0" }} />

              <Card
                bordered={false}
                style={{ boxShadow: "none", background: "transparent" }}
              >
                <Title level={5} style={{ marginBottom: "16px" }}>
                  Basic Information
                </Title>
                <Row gutter={[16, 16]}>
                  {user?.role === ROLES.STUDENT && (
                    <>
                      {[ROLES.MANAGER, ROLES.ADMIN, ROLES.ACADEMIC_MANAGER, ROLES.OPERATIONS_MANAGER].includes(loggedinUser.role) && (
                        <Col span={24}>
                          <Text strong>
                            <IdcardOutlined style={{ marginRight: "8px" }} />
                            Admission Number:
                          </Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.details_id?.admissionNumber}
                          </Text>
                        </Col>
                      )}
                      <Col span={24}>
                        <Text strong>
                          <IdcardOutlined style={{ marginRight: "8px" }} />
                          ID Card Number:
                        </Text>
                        <Text style={{ marginLeft: "8px" }}>
                          {user?.details_id?.idCardNumber}
                          {user?.details_id?.idCardStatus === false && <Tag color="error" className="ml-2">Deactivated</Tag>}
                        </Text>
                      </Col>
                    </>
                  )}
                  <Col span={24}>
                    <Text strong>
                      <EnvironmentOutlined style={{ marginRight: "8px" }} />
                      Center:
                    </Text>
                    <Text style={{ marginLeft: "8px" }}>
                      {currentUser?.center_name || "—"}
                    </Text>
                  </Col>
                  {(!isStudentDetail || loggedinUser.role !== ROLES.FACULTY) && (
                    <>
                      <Col span={24}>
                        <Text strong>
                          <MailOutlined style={{ marginRight: "8px" }} />
                          Email:
                        </Text>
                        <Text style={{ marginLeft: "8px" }}>{user?.email}</Text>
                      </Col>
                      <Col span={24}>
                        <Flex align="center" gap={2} wrap="wrap">
                          <Text strong>
                            <PhoneOutlined style={{ marginRight: "8px" }} />
                            Mobile Number:
                          </Text>
                          <Flex vertical>
                            <Text style={{ marginLeft: "8px" }}>{user?.phone},</Text>
                            <Text style={{ marginLeft: "8px" }}>
                              {user?.phone_alt}
                            </Text>
                          </Flex>
                          {canOpenWhatsAppChat && (
                            <Button
                              size="small"
                              icon={<WhatsAppOutlined />}
                              loading={whatsAppChatLoading}
                              disabled={!user?.phone}
                              onClick={openWhatsAppChat}
                              title="Open WhatsApp chat in a new window"
                            >
                              WhatsApp chat
                            </Button>
                          )}
                        </Flex>
                      </Col>
                    </>
                  )}
                  {user?.role === ROLES.STUDENT && (
                    <>
                      <Col span={24}>
                        <Text strong>
                          <CalendarOutlined style={{ marginRight: "8px" }} />
                          Date Of Birth:
                        </Text>
                        <Text style={{ marginLeft: "8px" }}>
                          {formatDate(user?.DOB) || "N/A"}
                        </Text>
                      </Col>
                      <Col span={24}>
                        <Text strong>Age:</Text>
                        <Text style={{ marginLeft: "8px" }}>
                          {calculateAge(user?.DOB) ?? "N/A"} years
                        </Text>
                      </Col>
                    </>
                  )}
                  <Col span={24}>
                    <Text strong>
                      <CalendarOutlined style={{ marginRight: "8px" }} />
                      Joined Date:
                    </Text>
                    <Text style={{ marginLeft: "8px" }}>
                      {formatDate(user?.DOJ || user?.createdAt) || "N/A"}
                    </Text>
                  </Col>
                </Row>
              </Card>
              <Divider style={{ margin: "16px 0" }} />

              {user?.role === ROLES.STUDENT && (
                <Card
                  bordered={false}
                  style={{ boxShadow: "none", background: "transparent" }}
                >
                  <Title level={5} style={{ marginBottom: "16px" }}>
                    Additional Information
                  </Title>
                  <Row gutter={[16, 16]}>
                    {isDiploma ? (
                      <>
                        <Col span={24}>
                          <Text strong>Course Enrolled:</Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.enrollment?.courseName}
                          </Text>
                        </Col>
                        <Col span={24}>
                          <Text strong>Batch:</Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.enrollment?.batchName}
                          </Text>
                        </Col>
                        <Col span={24}>
                          <Text strong>Intake:</Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.enrollment?.intakeName}
                          </Text>
                        </Col>
                        <Col span={24}>
                          <Text strong>
                            <CalendarOutlined style={{ marginRight: "8px" }} />
                            Course Joined Date:
                          </Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {formatDate(user?.enrollment?.start_date) || "N/A"}
                          </Text>
                        </Col>
                      </>
                    ) : (
                      <>
                        <Col span={24}>
                          <Text strong>Course Enrolled:</Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.details_id?.course?.course_name}
                          </Text>
                        </Col>
                        <Col span={24}>
                          <Text strong>
                            <CalendarOutlined style={{ marginRight: "8px" }} />
                            Course Joined Date:
                          </Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {formatDate(user?.details_id?.enrollment_date) || "N/A"}
                          </Text>
                        </Col>
                      </>
                    )}
                    <Col span={24}>
                      <Text strong>Status:</Text>
                      <Text
                        style={{ marginLeft: "8px", textTransform: "capitalize" }}
                      >
                        {user?.status}
                      </Text>
                    </Col>
                    {user?.status !== "active" && (user?.deactivation_reason || user?.deactivated_at) && (
                      <>
                        <Col span={24}>
                          <Text strong>Deactivation Reason:</Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {user?.deactivation_reason === "other"
                              ? user?.deactivation_reason_other
                              : STUDENT_DEACTIVATION_REASONS.find((r) => r.value === user?.deactivation_reason)?.label || user?.deactivation_reason || "N/A"}
                          </Text>
                        </Col>
                        <Col span={24}>
                          <Text strong>
                            <CalendarOutlined style={{ marginRight: "8px" }} />
                            Deactivated At:
                          </Text>
                          <Text style={{ marginLeft: "8px" }}>
                            {formatDate(user?.deactivated_at) || "N/A"}
                          </Text>
                        </Col>
                      </>
                    )}
                    {isDiploma ? (
                      <Col span={24}>
                        <Text strong>Attendance:</Text>
                        <Text style={{ marginLeft: 8 }}>
                          {user?.attendance?.attended || 0}/{user?.attendance?.total || 0}
                        </Text>
                      </Col>
                    ) : (
                      user && (
                        <>
                          <Col span={24}>
                            <Text strong>Attendance:</Text>
                            <Text style={{ marginLeft: 8 }}>
                              {user?.regularAttendedCount || 0}/{user?.details_id?.course?.total_session} (
                              {user?.regularAttendedCount || user?.details_id?.course?.total_session
                                ? Math.round(
                                  ((user?.regularAttendedCount) /
                                    (user?.details_id?.course?.total_session)) *
                                  100
                                )
                                : 0}
                              %)
                            </Text>
                          </Col>
                          <Col span={24}>
                            <Text strong>Additional Sessions:</Text>
                            <Text style={{ marginLeft: 8 }}>
                              {user?.additionalAttendedCount || 0}
                            </Text>
                          </Col>
                        </>
                      )
                    )}
                  </Row>
                </Card>
              )}

              {isStudentDetail && (
                <Card
                  bordered={false}
                  style={{ boxShadow: "none", background: "transparent" }}
                >
                  <DrawerActionButtons userDetails={currentUser} isDiploma={isDiploma} />
                </Card>
              )}
              {user?.role === ROLES.STUDENT && user?.details_id?.migrated?.history && user?.details_id?.migrated?.history.length > 0 && (
                <>
                  <Divider style={{ margin: "16px 0" }} />
                  <Card
                    bordered={false}
                    style={{ boxShadow: "none", background: "transparent" }}
                  >
                    <Title level={5} style={{ marginBottom: "16px" }}>
                      Migration History
                    </Title>
                    <Timeline
                      mode="left"
                      items={user.details_id.migrated.history.map((migration, index) => ({
                        color: index === user.details_id.migrated.history.length - 1 ? "green" : "blue",
                        dot: <EnvironmentOutlined style={{ fontSize: '16px' }} />,
                        children: (
                          <div style={{ padding: "4px 0" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                              <Text strong style={{ color: "#1890ff" }}>{migration.fromBranchName || "N/A"}</Text>
                              <SwapRightOutlined style={{ color: "#52c41a" }} />
                              <Text strong style={{ color: "#52c41a" }}>{migration.toBranchName || "N/A"}</Text>
                            </div>
                            <Text type="secondary" style={{ fontSize: "12px" }}>
                              <CalendarOutlined style={{ marginRight: "4px" }} />
                              {migration.date ? formatDate(migration.date) : "N/A"}
                            </Text>
                          </div>
                        ),
                      }))}
                    />
                  </Card>
                </>
              )}
            </div>
          </Col>
        </Row>
      </Drawer>
      {(!isStudentDetail || loggedinUser.role !== ROLES.FACULTY) && (
        <EditUserModal
          user={user}
          visible={isEditModalVisible}
          onCancel={() => setIsEditModalVisible(false)}
          onSave={handleSave}
          isStudentDetail={isStudentDetail}
        />
      )}
    </>
  );
};

UserDetailsDrawer.propTypes = {
  user: PropTypes.object,
  visible: PropTypes.bool,
  onClose: PropTypes.func,
  showActions: PropTypes.bool,
  isStudentDetail: PropTypes.bool,
  isDiploma: PropTypes.bool,
};

export default UserDetailsDrawer;
