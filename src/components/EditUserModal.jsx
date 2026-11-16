import React from 'react';
import { Modal, Button, Form, Typography, Switch, Divider } from 'antd';
import CustomForm from '@components/form/CustomForm';
import CustomInput from '@components/form/CustomInput';
import CustomDatePicker from '@components/form/CustomDatePicker';
import CustomCheckbox from '@components/form/CustomCheckBox';
import CustomSelect from '@components/form/CustomSelect';
import studentStore from '@stores/StudentStore';
import dayjs from 'dayjs';
import ProfileImageUploader from '@components/ProfileImageUploader';
import { useStore } from 'zustand';
import userStore from '@stores/UserStore';
import { ROLES } from '@utils/constants';
import { calculateAge } from '@utils/helper';

const { Text } = Typography;

const EditUserModal = ({ user, visible, onCancel, onSave, isStudentDetail = false }) => {
  const [form] = Form.useForm(); // Initialize form
  const dobValue = Form.useWatch('DOB', form);
  const gstEnabled = Form.useWatch(['gst', 'gstEnabled'], form);
  // Prefill form with user data when modal opens
  const { user: loggedinUser } = useStore(userStore)
  const { reusableIdCards, getReusableCards } = studentStore()

  const initialValues = {
    username: user?.username,
    email: user?.email,
    DOB: dayjs(user?.DOB),
    phone: user?.phone,
    phone_alt: user?.phone_alt,
    address: user?.address,
    school_uni_work: user?.school_uni_work,
    profile_img: user?.profile_img || "https://app.schoolofathens.art/images/default.jpg",
    allow_additional_session_request: user?.allow_additional_session_request !== false,
    idCardNumber: user?.details_id?.idCardNumber ? [user.details_id.idCardNumber] : [],
    gst: {
      gstEnabled: user?.details_id?.gst?.gstEnabled ?? false,
      gstin: user?.details_id?.gst?.gstin ?? '',
      legalName: user?.details_id?.gst?.legalName ?? '',
      address: user?.details_id?.gst?.address ?? '',
    },
  }

  React.useEffect(() => {
    if (visible && isStudentDetail && user?.center_id) {
      getReusableCards(user.center_id);
    }
  }, [visible, isStudentDetail, user?.center_id]);

  React.useEffect(() => {
    if (visible && user) {
      form.setFieldsValue(initialValues);
    }
  }, [visible, user, form]);

  // Handle form submission
  const handleSubmit = async (values) => {
    // values.DOB = values.DOB ? values.DOB.toISOString() : null; // Convert date to ISO string
    const formattedDate = values.DOB?.format('YYYY-MM-DD');
    const formattedDOJ = values.DOJ?.format('YYYY-MM-DD');
    values.DOB = formattedDate ? new Date(formattedDate) : null; // Convert date to Date object
    values.DOJ = formattedDOJ ? new Date(formattedDOJ) : null; // Convert date to Date object

    // Convert idCardNumber array to string
    if (Array.isArray(values.idCardNumber)) {
      values.idCardNumber = values.idCardNumber[0] || null;
    }

    // Empty password keeps the current one
    if (!values.password) {
      delete values.password;
    }

    await onSave(values);
    form.resetFields();
  };

  return (
    <Modal
      title="Edit User Details"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={600}
    >
      <CustomForm form={form} action={handleSubmit} initialValues={initialValues}>
        <ProfileImageUploader
          form={form}
          name={"profile_img"}
          path={`uploads/profile_img/${user?._id}`}
        />
        <CustomInput
          name="username"
          label="Full Name"
          placeholder="Enter username"
        />
        {(loggedinUser.role === ROLES.ADMIN || loggedinUser.role === ROLES.OPERATIONS_MANAGER) && (
          <CustomInput
            name="email"
            label="Email Address"
            placeholder="Enter email address"
            required={false}
            type="email"
          />
        )}
        <CustomDatePicker
          name={"DOB"}
          label={"Date Of Birth"}
          placeholder='DOB'
          className='w-full'
        />
        {dobValue && (
          <div className='px-2 py-2 mt-2 mb-4 bg-stone-500'>
            <Text type="secondary">Calculated Age: <strong>{calculateAge(dobValue.toDate())} years</strong></Text>
          </div>
        )}
        <CustomDatePicker
          name={"DOJ"}
          label={"Date Of Joining"}
          placeholder='DOJ'
          className='w-full'
          required={false}
        />
        <CustomInput
          name="phone"
          label="Mobile Number"
          placeholder="+91 7884574875"
        />
        <CustomInput
          name="phone_alt"
          label="Alternate Mobile Number"
          placeholder="+91 7884574875"
          required={false}
        />
        <CustomInput
          name="address"
          label="Address"
          placeholder="Enter your address"
        />
        {(isStudentDetail || loggedinUser.role === ROLES.STUDENT) &&
          <CustomInput
            name="school_uni_work"
            label="Scool / University / Company Name"
            placeholder="Scool / University / Company Name"
          />
        }
        {isStudentDetail && loggedinUser.role === ROLES.ADMIN && (
          <CustomInput
            name="password"
            label="New Password"
            placeholder="Enter new password"
            type="password"
            required={false}
            inputProps={{ autoComplete: "new-password" }}
            extra="Leave empty to keep current password"
          />
        )}
        {isStudentDetail && (
          <CustomSelect
            name={"idCardNumber"}
            options={reusableIdCards?.map(c => ({ label: `Reusable: ${c.code}`, value: c.code })) || []}
            label={"Assign ID Card (Select from Pool or Type New)"}
            placeholder="Select a returned card or type a new one"
            showSearch
            allowClear
            required={false}
            mode="tags"
            maxCount={1}
          />
        )}
        {isStudentDetail && (
          <>
            <Divider orientation="left" style={{ fontSize: 13, color: '#888', marginTop: 12, marginBottom: 8 }}>GST Details <Text type="secondary" style={{ fontSize: 11 }}>(Optional)</Text></Divider>
            <Form.Item name={['gst', 'gstEnabled']} valuePropName="checked" label="Enable GST Billing">
              <Switch checkedChildren="GST On" unCheckedChildren="GST Off" />
            </Form.Item>
            {gstEnabled && (
              <>
                <CustomInput
                  name={['gst', 'gstin']}
                  label="GSTIN"
                  placeholder="e.g. 29ABCDE1234F1Z5"
                  required={false}
                />
                <CustomInput
                  name={['gst', 'legalName']}
                  label="Legal / Company Name"
                  placeholder="As registered on GST portal"
                  required={false}
                />
                <CustomInput
                  name={['gst', 'address']}
                  label="GST Billing Address"
                  placeholder="Registered GST address"
                  required={false}
                />
              </>
            )}
          </>
        )}
        <Button type="primary" htmlType="submit" className='mt-4'>
          Save Changes
        </Button>
      </CustomForm>
    </Modal>
  );
};

export default EditUserModal;
