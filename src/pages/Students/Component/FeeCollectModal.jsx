import { useEffect } from 'react';
import PropTypes from 'prop-types';
import dayjs from 'dayjs';
import { Alert, Checkbox, Form, Modal, Typography } from 'antd';
import CustomInput from '@components/form/CustomInput';
import CustomSelect from '@components/form/CustomSelect';
import CustomDatePicker from '@components/form/CustomDatePicker';
import TransactionIdInput from '@components/form/TransactionIdInput';
import { paymentMethods } from '@utils/constants';
import { formatDate } from '@utils/helper';

const rupees = (value) => `₹${(Number(value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// Collect money against one fee-plan due. Submitting creates a paid invoice for exactly
// the amount entered. Partial plans may collect less than what is left.
function FeeCollectModal({ open, due, remaining, allowPartial, walletBalance, submitting, onSubmit, onCancel }) {
  const [form] = Form.useForm();
  const useWallet = Form.useWatch('useWallet', form);
  const amount = Form.useWatch('amount', form);

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ amount: remaining, payment_date: dayjs(), useWallet: false });
    }
  }, [open, remaining, form]);

  const walletUsed = useWallet ? Math.min(walletBalance, Number(amount) || 0) : 0;

  const handleOk = async () => {
    const values = await form.validateFields();
    await onSubmit({ ...values, amount: Number(values.amount) });
  };

  return (
    <Modal
      title="Collect payment"
      open={open}
      onCancel={onCancel}
      onOk={handleOk}
      okText="Collect & create invoice"
      confirmLoading={submitting}
      destroyOnClose
    >
      {due && (
        <Typography.Paragraph type="secondary">
          Due {formatDate(due.month, 'DD MMM YYYY')} · left to collect <strong>{rupees(remaining)}</strong>
        </Typography.Paragraph>
      )}
      <Form form={form} layout="vertical">
        <CustomInput
          name="amount"
          label="Amount collected (₹, incl. tax)"
          type="number"
          inputProps={{ disabled: !allowPartial }}
          extra={allowPartial ? 'Any amount up to what is left' : 'This due is collected in full'}
          rules={[{
            validator: (_, value) => {
              const n = Number(value);
              if (!(n > 0)) return Promise.reject(new Error('Enter an amount greater than 0'));
              if (n > remaining + 0.5) return Promise.reject(new Error(`Only ${rupees(remaining)} is left on this due`));
              return Promise.resolve();
            },
          }]}
        />
        {walletBalance > 0 && (
          <Form.Item name="useWallet" valuePropName="checked">
            <Checkbox onChange={(e) => e.target.checked && form.setFieldValue('payment_method', 'wallet')}>
              Use wallet balance ({rupees(walletBalance)} available)
            </Checkbox>
          </Form.Item>
        )}
        {walletUsed > 0 && (
          <Alert
            className="mb-4"
            type="success"
            showIcon
            message={`${rupees(walletUsed)} from the wallet`}
            description={`Collect ${rupees((Number(amount) || 0) - walletUsed)} by the payment method below.`}
          />
        )}
        <CustomSelect name="payment_method" label="Payment Method" options={paymentMethods} />
        <TransactionIdInput />
        <CustomDatePicker name="payment_date" label="Payment Date" className="w-full" disabledMode="after" targetDate={dayjs()} />
      </Form>
    </Modal>
  );
}

FeeCollectModal.propTypes = {
  open: PropTypes.bool,
  due: PropTypes.object,
  remaining: PropTypes.number,
  allowPartial: PropTypes.bool,
  walletBalance: PropTypes.number,
  submitting: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default FeeCollectModal;
