import { useEffect, useMemo } from "react";
import { Modal, Form, Input, Select, DatePicker, Radio } from "antd";
import dayjs from "dayjs";
import { useStore } from 'zustand';
import courseStore from '@stores/CourseStore';
import CustomSelect from "@components/form/CustomSelect";
import { age_categories, classPreferenceOptions, ENQUIRY_ENROLL_MODES as ENROLL_MODES } from "@utils/constants";
import centersStore from "@stores/CentersStore";
import CustomSwitch from '@components/form/CustomSwitch';

const { TextArea } = Input;

const STAGES = ["New", "Demo", "Enrolled", "Closed"];
const DEMO_STATUSES = ["Scheduled", "Completed", "Cancelled"];

const EditEnquiryModal = ({ enquiry, visible, onCancel, onSave }) => {
  const { getCourses, courses, total, loading: courseLoading } = useStore(courseStore)
  const { centers, getCenters } = useStore(centersStore)
  const options = useMemo(() => courses?.map(course => ({ label: course.course_name, value: course._id })), [courses])
  const [form] = Form.useForm();
  const selectedStage = Form.useWatch("stage", form);
  const enrollMode = Form.useWatch("enrollMode", form);
  const isMovingToEnrolled = selectedStage === "Enrolled" && enquiry?.stage !== "Enrolled";
  const interestedCourseOptions = useMemo(
    () => (enquiry?.selectedCourses || []).map((c) => ({ label: c.course_name, value: c._id })),
    [enquiry]
  );

  useEffect(() => {
    if (enquiry) {
      form.setFieldsValue({
        name: enquiry?.name,
        phoneNumber: enquiry?.phoneNumber,
        ageCategory: enquiry?.ageCategory,
        foundUsBy: enquiry?.foundUsBy,
        modeOfEnquiry: enquiry?.modeOfEnquiry,
        classPreference: enquiry?.classPreference,
        isReferral: Boolean(enquiry?.isReferral),
        stage: enquiry?.stage,
        selectedCourses: enquiry?.selectedCourses?.map(c => c._id),
        remarks: enquiry?.remarks || "",
        demoSlotStatus: enquiry?.demoSlot?.status,
        demoSlotScheduledAt: enquiry?.demoSlot?.scheduledAt
          ? dayjs(enquiry.demoSlot.scheduledAt)
          : null,
        demoNotes: enquiry?.demoSlot?.notes || "",
        centerId: enquiry?.centerId?._id || enquiry?.centerId,
        place: enquiry?.place || "",
        enrollMode: ENROLL_MODES.REGISTER,
        enrollmentCourseId: undefined,
      });
    }
  }, [enquiry]);

  useEffect(() => {
    if (!courses || total === 0 || courses.length < total) {
      getCourses(0)
    }
    getCenters(0)
  }, [])

  const handleOk = () => {
    form.validateFields().then((values) => {
      const sanitizedValues = {
        ...values,
        ...(values.phoneNumber && typeof values.phoneNumber === 'string'
          ? { phoneNumber: values.phoneNumber.trim().replace(/[\s()-]/g, '') }
          : {}),
      };
      onSave(sanitizedValues);
    });
  };

  return (
    <Modal
      title="Edit Enquiry"
      open={visible}
      onCancel={onCancel}
      onOk={handleOk}
      okText="Save"
      cancelText="Cancel"
      centered
    >
      <Form form={form} layout="vertical">

        <Form.Item label="Name" name="name" rules={[{ required: true }]}>
          <Input placeholder="Enter name" />
        </Form.Item>

        <Form.Item label="Phone Number" name="phoneNumber">
          <Input placeholder="Enter phone number" />
        </Form.Item>

        <Form.Item label="Place" name="place">
          <Input placeholder="Enter place" />
        </Form.Item>

        <CustomSelect
          label={'Center'}
          name={'centerId'}
          options={centers?.map(c => ({ label: c.center_name, value: c._id }))}
        />

        <CustomSelect
          label={'Age Category'}
          name={'ageCategory'}
          options={age_categories}
        />

        <Form.Item label="How they found us" name="foundUsBy">
          <Input placeholder="eg: Instagram, Google Search" />
        </Form.Item>

        <Form.Item label="Mode of Enquiry" name="modeOfEnquiry">
          <Select placeholder="Select mode">
            <Select.Option value="Walk-in">Walk-in</Select.Option>
            <Select.Option value="Call">Call</Select.Option>
            <Select.Option value="Online">Online</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item label="Class Preference" name="classPreference">
          <Select placeholder="Weekday or Weekend" options={classPreferenceOptions} allowClear />
        </Form.Item>

        <CustomSwitch name="isReferral" label="Referral offer?" />

        <Form.Item label="Courses Interested" name="selectedCourses">
          <Select
            mode="multiple"
            placeholder="Select courses"
            options={options}
          />
        </Form.Item>

        <Form.Item label="Stage" name="stage">
          <Select placeholder="Select stage">
            {STAGES.map((s) => (
              <Select.Option key={s} value={s}>
                {s}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        {isMovingToEnrolled && (
          <>
            <Form.Item label="How to enroll" name="enrollMode">
              <Radio.Group>
                <Radio value={ENROLL_MODES.REGISTER}>Register student</Radio>
                <Radio value={ENROLL_MODES.WITHOUT_REGISTRATION}>Mark enrolled without registration</Radio>
              </Radio.Group>
            </Form.Item>

            {enrollMode === ENROLL_MODES.WITHOUT_REGISTRATION && (
              <Form.Item label="Enrolled Course" name="enrollmentCourseId">
                <Select placeholder="Select enrolled course (optional)" options={interestedCourseOptions} allowClear />
              </Form.Item>
            )}
          </>
        )}

        {/* Demo Slot Fields */}
        <Form.Item label="Demo Status" name="demoSlotStatus">
          <Select placeholder="Select demo status">
            {DEMO_STATUSES.map((s) => (
              <Select.Option key={s} value={s}>
                {s}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item label="Demo Scheduled At" name="demoSlotScheduledAt">
          <DatePicker showTime className="w-full" />
        </Form.Item>

        <Form.Item label="Demo Notes" name="demoNotes">
          <TextArea rows={3} placeholder="Demo slot notes" />
        </Form.Item>

        {/* General Remarks */}
        <Form.Item label="Remarks" name="remarks">
          <TextArea rows={3} placeholder="Additional remarks" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default EditEnquiryModal;
