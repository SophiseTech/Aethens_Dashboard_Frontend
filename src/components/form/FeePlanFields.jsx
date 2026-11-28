import { Alert } from 'antd';
import PropTypes from 'prop-types';
import CustomDatePicker from '@components/form/CustomDatePicker';
import CustomInput from '@components/form/CustomInput';
import CustomSelect from '@components/form/CustomSelect';
import { feeOptions } from '@utils/constants';

// Fee plan fields shared by student registration (short-term and diploma) and the Fees
// tab's "Edit fee plan". feeType is the watched `type` field of the surrounding form.
function FeePlanFields({ feeType, showInvoiceNote = false }) {
  return (
    <>
      <CustomInput name="total_course_fee" label="Total Course Fee" type="number" />
      <CustomSelect name="type" options={feeOptions} label="Payment Method" />
      {feeType === 'monthly' && (
        <>
          <CustomDatePicker name="start_date" label="Installment Start Date" className="w-full" />
          <CustomInput name="numberOfInstallments" label="Number of installments" type="number" />
        </>
      )}
      {feeType === 'single' && (
        <CustomInput name="discountAmount" label="Discount Amount" type="number" required={false} />
      )}
      <CustomInput name="reg_fee" label="Total Registration Fee (Exc. Tax)" type="number" placeholder="3500" />
      {showInvoiceNote && (
        <Alert
          className="mb-4"
          type="info"
          showIcon
          message="No invoice is created at registration"
          description="Collect payments from the student's Fees tab — each collection creates its invoice. If the fee type or amount is wrong, edit the fee plan there before collecting."
        />
      )}
    </>
  );
}

FeePlanFields.propTypes = {
  feeType: PropTypes.oneOf(['single', 'partial', 'monthly', undefined, null]),
  showInvoiceNote: PropTypes.bool,
};

export default FeePlanFields;
