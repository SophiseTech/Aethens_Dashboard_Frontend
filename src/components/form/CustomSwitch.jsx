import { Form, Switch } from 'antd';
import PropTypes from 'prop-types';

// Boolean toggle form field (same Form.Item wiring as CustomCheckbox)
function CustomSwitch({ name, label, className = "", disabled = false, inputProps = {} }) {
  return (
    <Form.Item name={name} label={label} valuePropName="checked" className="w-full">
      <Switch className={className} disabled={disabled} {...inputProps} />
    </Form.Item>
  );
}

CustomSwitch.propTypes = {
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  className: PropTypes.string,
  disabled: PropTypes.bool,
  inputProps: PropTypes.object,
};

export default CustomSwitch;
