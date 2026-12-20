/* eslint-disable react-hooks/exhaustive-deps */
import {
  Modal,
  Button,
  Select,
  Typography,
  Space,
  Flex,
  Card,
  message,
  Input,
  Radio,
  InputNumber,
  DatePicker,
  Alert,
  Divider,
  Spin,
  Checkbox,
} from 'antd';
import { useEffect, useState } from 'react';
import courseService from '@/services/Course';
import studentService from '@/services/Student';
import { FeeService } from '@/services/Fee';
import { isUserActive, calculateAge, formatDate } from '@utils/helper';
import PropTypes from 'prop-types';
import dayjs from 'dayjs';
import { SINGLE_FEE_DISCOUNT } from '@utils/constants';

const { Title, Text } = Typography;

const PAYMENT_TYPES = [
  { label: 'Single (Full)', value: 'single' },
  { label: 'Partial', value: 'partial' },
  { label: 'Monthly', value: 'monthly' },
];

// How the current course ends. Only "completed" locks the course for good; the other two
// let the student come back to it later as a fresh enrollment.
const COURSE_OUTCOMES = [
  { value: 'completed', label: 'Course completed (upgrade)' },
  { value: 'wrong_course', label: 'Wrong course selected at registration' },
  { value: 'student_shift', label: 'Student is shifting (not completed)' },
];

// A history entry locks its course unless it records an unfinished migration (older
// entries have no migration_type and count as completed)
const isLockingHistory = (entry) => entry?.migration_type !== 'not_completed';

function MigrateCourse({ student }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedCourseData, setSelectedCourseData] = useState(null);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [processing, setProcessing] = useState(false);
  // course id → { locked, unfinished } from the student's course history
  const [prevCourses, setPrevCourses] = useState(new Map());

  // Pending fees state
  const [pendingFees, setPendingFees] = useState(null);
  const [loadingFees, setLoadingFees] = useState(false);

  /**
   * generateFeeAccount:
   *   true  → Path A: close old, credit wallet, create new fee account with fresh payment details
   *   false → Path B: close old, mark old bills migration_closed, copy fee account to new course
   */
  const [generateFeeAccount, setGenerateFeeAccount] = useState(true);
  const [paymentType, setPaymentType] = useState('single');
  const [courseFee, setCourseFee] = useState(null);
  const [regFee, setRegFee] = useState(3500);
  // Admission (registration) fee was already paid on the current course. Checked by default.
  // Completed course: not charged again. Not completed: the item stays on the new plan so the
  // wallet refund of the paid amount pays it.
  const [regFeeAlreadyPaid, setRegFeeAlreadyPaid] = useState(true);
  const [numberOfInstallments, setNumberOfInstallments] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [courseOutcome, setCourseOutcome] = useState(null);
  const [migrationNote, setMigrationNote] = useState('');
  const isCourseCompleted = courseOutcome === 'completed';
  const leavesUnfinished = courseOutcome === 'wrong_course' || courseOutcome === 'student_shift';
  const regFeeWaived = regFeeAlreadyPaid && isCourseCompleted;
  const [discountAmount, setDiscountAmount] = useState(SINGLE_FEE_DISCOUNT);

  useEffect(() => {
    if (!isModalOpen) return;

    const fetchData = async () => {
      try {
        setLoadingCourses(true);
        setLoadingFees(true);

        const [res, prevCoursesResponse, feesResponse] = await Promise.all([
          courseService.getCourses({}, 0, 0),
          studentService.getCourseHistory(0, 0, { query: { user_id: student?._id } }),
          FeeService.getFeeDetailsByStudent(student?._id),
        ]);

        const prevCoursesMap = new Map();
        for (const entry of prevCoursesResponse?.courseHistories || []) {
          const key = String(entry.course_id);
          const current = prevCoursesMap.get(key) || { locked: false, unfinished: false };
          if (isLockingHistory(entry)) current.locked = true;
          else current.unfinished = true;
          prevCoursesMap.set(key, current);
        }
        setPrevCourses(prevCoursesMap);

        const availableCourses =
          res?.courses?.filter(
            (c) => c._id !== (student?.details_id?.course_id?._id || student?.details_id?.course_id)
          ) || [];
        setCourses(availableCourses);

        const feeData = feesResponse?.data;
        setPendingFees(feeData?.summary || null);
      } catch (err) {
        console.error(err);
        message.error('Failed to load data');
      } finally {
        setLoadingCourses(false);
        setLoadingFees(false);
      }
    };

    fetchData();
  }, [isModalOpen, student._id]);

  const handleCancel = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
    setSelectedCourseData(null);
    setGenerateFeeAccount(true);
    setPaymentType('single');
    setCourseFee(null);
    setRegFee(3500);
    setRegFeeAlreadyPaid(true);
    setNumberOfInstallments(null);
    setStartDate(null);
    setPendingFees(null);
    setCourseOutcome(null);
    setMigrationNote('');
  };

  const handleCourseChange = (value) => {
    setSelectedCourse(value);
    const course = courses.find((c) => c._id === value);
    setSelectedCourseData(course || null);
    setCourseFee(course?.rate || null);
  };

  const buildFeeAccountData = () => {
    if (!generateFeeAccount || !selectedCourse) return null;

    const base = {
      student_id: student.details_id?._id,
      user_id: student._id,
      course_id: selectedCourse,
      center_id: student.details_id?.center_id || student.center_id,
      type: paymentType,
      total_course_fee: courseFee ?? selectedCourseData?.rate ?? 0,
      reg_fee: regFeeWaived ? 0 : regFee,
      isCourseCompleted,
    };

    // Partial plans take payments from the Fees tab after migration (no upfront amount here)
    if (paymentType === 'monthly') {
      return {
        ...base,
        numberOfInstallments,
        start_date: startDate ? startDate.toISOString() : new Date().toISOString(),
      };
    }
    if (paymentType === 'single') {
      return {
        ...base,
        discountAmount,
      };
    }
    return base;
  };

  const isFeeFormValid = () => {
    if (!generateFeeAccount) return true; // copy path needs no extra fields
    if (paymentType === 'monthly' && (!numberOfInstallments || !startDate)) return false;
    return true;
  };

  const handleMigration = () => {
    if (!selectedCourse) {
      message.warning('Please select a new course');
      return;
    }
    if (!courseOutcome) {
      message.warning('Please choose how the current course is ending');
      return;
    }
    if (!isFeeFormValid()) {
      message.warning('Please fill in all fee account fields');
      return;
    }

    const paid = pendingFees?.amountPaid || 0;
    const content = leavesUnfinished
      ? `The current course ends unfinished (${courseOutcome === 'wrong_course' ? 'wrong course selected at registration' : 'student shifting'}). ` +
        `Its slots will be deactivated, pending slot requests rejected and materials not yet collected cancelled. ` +
        `All its fee bills will be voided and the fee account closed${paid > 0 ? ` — ₹${paid.toLocaleString()} collected will be refunded to the wallet` : ''}. ` +
        `A new fee plan is created for the new course (no invoice until fees are collected). The student can be migrated back to this course later.`
      : `The current course is marked completed and can't be migrated back to. Its slots will be deactivated, pending slot requests rejected, ` +
        `unpaid bills closed and materials not yet collected marked as not collected. Fees already paid stay with the completed course.` +
        (!generateFeeAccount ? ' The existing fee structure will be copied to the new course.' : '');

    Modal.confirm({
      title: 'Confirm Course Migration',
      content,
      okText: 'Migrate Course',
      cancelText: 'Cancel',
      okType: 'primary',
      onOk: async () => {
        try {
          setProcessing(true);
          await studentService.migrateStudentCourse(
            student._id,
            student?.details_id?._id,
            selectedCourse,
            true,
            {
              generateFeeAccount,
              feeAccountData: buildFeeAccountData(),
            },
            {
              completed: isCourseCompleted,
              reason: leavesUnfinished ? courseOutcome : undefined,
              note: migrationNote.trim() || undefined,
            }
          );
          message.success('Course migrated successfully');
          handleCancel();
        } catch (error) {
          console.error(error);
          message.error(error?.message || 'Failed to migrate course');
        } finally {
          setProcessing(false);
        }
      },
    });
  };

  const hasPendingBalance = pendingFees?.balance > 10;
  const fullyPaid = pendingFees && pendingFees.amountPaid > 0 && pendingFees.balance <= 10;

  return (
    <>
      <Button onClick={() => setIsModalOpen(true)} disabled={!isUserActive(student)} variant='filled' color='purple'>
        Migrate Course
      </Button>

      <Modal
        title={<Title level={4}>Migrate Course</Title>}
        open={isModalOpen}
        onCancel={handleCancel}
        footer={null}
        destroyOnClose
        width={620}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>

          {/* Student Info */}
          <Card size="small">
            <Space direction="vertical" size="small">
              <div><Text strong>Student: </Text><Text>{student.username}</Text></div>
              <div><Text strong>Age: </Text><Text>{calculateAge(student?.DOB) ?? 'N/A'} years</Text></div>
              <div><Text strong>Current Course: </Text><Text>{student.details_id?.course?.course_name || 'N/A'}</Text></div>
              <div><Text strong>Joined: </Text><Text>{formatDate(student?.details_id?.enrollment_date) || 'N/A'}</Text></div>
            </Space>
          </Card>

          {/* Pending Fees */}
          {loadingFees ? (
            <Flex justify="center"><Spin size="small" /></Flex>
          ) : hasPendingBalance ? (
            <Alert
              type="warning"
              showIcon
              message="Pending Fees on Current Course"
              description={
                <Space direction="vertical" size={2}>
                  <Text>Total: <Text strong>₹{pendingFees.totalFees?.toLocaleString()}</Text></Text>
                  <Text>Paid: <Text strong>₹{pendingFees.amountPaid?.toLocaleString()}</Text></Text>
                  <Text type="danger">Balance: <Text strong type="danger">₹{pendingFees.balance?.toLocaleString()}</Text></Text>
                </Space>
              }
            />
          ) : fullyPaid ? (
            <Alert
              type="success"
              showIcon
              message="All fees cleared on current course"
              description={
                <Text>
                  Paid amount: ₹{pendingFees.amountPaid?.toLocaleString()}. It is refunded to the wallet only if the course ends unfinished.
                </Text>
              }
            />
          ) : null}

          {/* Course Selection */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>Select New Course</Text>
            <Select
              style={{ width: '100%' }}
              placeholder="Select New Course"
              value={selectedCourse}
              onChange={handleCourseChange}
              loading={loadingCourses}
              options={courses.map((course) => {
                const history = prevCourses.get(String(course._id));
                return {
                  label: history?.locked
                    ? `${course.course_name} (completed)`
                    : history?.unfinished
                      ? `${course.course_name} (left unfinished earlier)`
                      : course.course_name,
                  value: course._id,
                  disabled: Boolean(history?.locked),
                };
              })}
            />
          </div>

          {/* How the current course ends */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>How is the current course ending?</Text>
            <Radio.Group
              value={courseOutcome}
              onChange={(e) => setCourseOutcome(e.target.value)}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
              options={COURSE_OUTCOMES}
            />
            <div style={{ marginTop: 6 }}>
              {isCourseCompleted && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  The course stays locked for this student. Fees already paid (₹{pendingFees?.amountPaid?.toLocaleString() || 0}) are <Text strong type="danger">NOT</Text> refunded.
                </Text>
              )}
              {leavesUnfinished && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  All fee bills of the current course are voided, ₹{pendingFees?.amountPaid?.toLocaleString() || 0} collected is refunded to the wallet and its fee account closed. The student can come back to this course later as a fresh enrollment.
                  {courseOutcome === 'wrong_course' && ' The original enrollment date is kept.'}
                </Text>
              )}
            </div>
            {leavesUnfinished && (
              <Input.TextArea
                style={{ marginTop: 8 }}
                rows={2}
                maxLength={300}
                placeholder="Note (optional)"
                value={migrationNote}
                onChange={(e) => setMigrationNote(e.target.value)}
              />
            )}
          </div>

          <Divider style={{ margin: '4px 0' }} />

          {/* Fee Account Checkbox */}
          <div>
            {/* <Checkbox
              checked={!generateFeeAccount}
              onChange={(e) => setGenerateFeeAccount(!e.target.checked)}
            >
              <Text strong>Use old fee structure</Text>
            </Checkbox>
            <div style={{ marginTop: 4, paddingLeft: 24 }}>
              {!generateFeeAccount ? (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  New fee account will follow same bill and fee status. New course fee same as old course fee.
                </Text>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  New fee account and refund of all paid bills to wallet.
                </Text>
              )}
            </div> */}

          </div>


          {/* New fee account fields (Path A only) */}
          {generateFeeAccount && (
            <Card size="small" title="New Fee Account Details">
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>

                {/* Payment Type */}
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>Payment Type</Text>
                  <Radio.Group
                    value={paymentType}
                    onChange={(e) => setPaymentType(e.target.value)}
                    options={PAYMENT_TYPES}
                    optionType="button"
                    buttonStyle="solid"
                  />
                </div>

                {/* Registration Fee */}
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>Registration Fee</Text>
                  <Checkbox
                    checked={regFeeAlreadyPaid}
                    onChange={(e) => setRegFeeAlreadyPaid(e.target.checked)}
                    style={{ marginBottom: 6 }}
                  >
                    Admission (registration) fee already paid
                  </Checkbox>
                  <InputNumber
                    style={{ width: '100%' }}
                    placeholder="Registration fee"
                    value={regFeeWaived ? 0 : regFee}
                    disabled={regFeeWaived}
                    onChange={(val) => setRegFee(val)}
                    min={0}
                    prefix="₹"
                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v.replace(/₦\s?|(,*)/g, '')}
                  />
                </div>

                {/* Course Fee */}
                <div>
                  <Text strong style={{ display: 'block', marginBottom: 6 }}>Course Fee</Text>
                  <InputNumber
                    style={{ width: '100%' }}
                    placeholder="Course fee"
                    value={courseFee}
                    onChange={(val) => setCourseFee(val)}
                    min={0}
                    prefix="₹"
                    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(v) => v.replace(/₹\s?|(,*)/g, '')}
                  />
                </div>

                {/* Single payment - discount field */}
                {paymentType === 'single' && (
                  <div>
                    <Text strong style={{ display: 'block', marginBottom: 6 }}>Discount Amount</Text>
                    <InputNumber
                      style={{ width: '100%' }}
                      placeholder="Discount amount"
                      value={discountAmount}
                      onChange={(val) => setDiscountAmount(val)}
                      min={0}
                      max={courseFee ?? selectedCourseData?.rate ?? undefined}
                      prefix="₹"
                      formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      parser={(v) => v.replace(/₹\s?|(,*)/g, '')}
                    />
                  </div>
                )}

                {/* Monthly — installments + start date */}
                {paymentType === 'monthly' && (
                  <>
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>Number of Installments</Text>
                      <InputNumber
                        style={{ width: '100%' }}
                        placeholder="e.g. 6"
                        value={numberOfInstallments}
                        onChange={(val) => setNumberOfInstallments(val)}
                        min={1}
                        max={60}
                      />
                    </div>
                    <div>
                      <Text strong style={{ display: 'block', marginBottom: 6 }}>Start Date</Text>
                      <DatePicker
                        style={{ width: '100%' }}
                        placeholder="Select start date"
                        value={startDate ? dayjs(startDate) : null}
                        onChange={(date) => setStartDate(date ? date.toDate() : null)}
                      // disabledDate={(current) => current && current < dayjs().startOf('day')}
                      />
                    </div>
                  </>
                )}
              </Space>
            </Card>
          )}

          {/* Actions */}
          <Flex justify="end" gap={10} wrap="wrap">
            <Button onClick={handleCancel}>Cancel</Button>
            <Button
              type="primary"
              onClick={handleMigration}
              loading={processing}
              disabled={!selectedCourse || processing}
            >
              Migrate Course
            </Button>
          </Flex>
        </Space>
      </Modal>
    </>
  );
}

MigrateCourse.propTypes = {
  student: PropTypes.shape({
    _id: PropTypes.string,
    username: PropTypes.string,
    course_id: PropTypes.string,
    center_id: PropTypes.string,
    DOB: PropTypes.string,
    details_id: PropTypes.shape({
      _id: PropTypes.string,
      center_id: PropTypes.string,
      course_id: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({ _id: PropTypes.string }),
      ]),
      course: PropTypes.shape({ course_name: PropTypes.string }),
      enrollment_date: PropTypes.string,
    }),
  }).isRequired,
};

export default MigrateCourse;
