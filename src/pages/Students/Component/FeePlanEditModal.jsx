import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { Alert, Form, Modal } from 'antd';
import FeePlanFields from '@components/form/FeePlanFields';

// Fix a fee plan entered wrongly at registration (type, course fee, reg fee, discount,
// installments). Only possible while nothing has been collected; the dues are rebuilt
// and any unpaid invoice for the old plan is voided.
function FeePlanEditModal({ open, initialValues, submitting, onSubmit, onCancel }) {
  const [form] = Form.useForm();
  const feeType = Form.useWatch('type', form);

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue(initialValues);
    }
  }, [open, initialValues, form]);

  const handleOk = async () => {
    const values = await form.validateFields();
    await onSubmit(values);
  };

  return (
    <Modal
      title="Edit fee plan"
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText="Save plan"
      confirmLoading={submitting}
      destroyOnClose
    >
      <Alert
        className="mb-4"
        type="info"
        showIcon
        message="Nothing has been collected yet, so the whole plan can be changed."
        description="The dues are rebuilt from these values. An unpaid invoice raised for the old plan is voided."
      />
      <Form form={form} layout="vertical">
        <FeePlanFields feeType={feeType} />
      </Form>
    </Modal>
  );
}

FeePlanEditModal.propTypes = {
  open: PropTypes.bool,
  initialValues: PropTypes.object,
  submitting: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default FeePlanEditModal;
