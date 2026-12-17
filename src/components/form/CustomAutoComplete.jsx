import { Form, Select } from 'antd';
import React from 'react';

// allowNew: a single value that can also be typed freely (new entries are accepted as-is).
// Without it the field keeps its original multi-select behaviour.
function CustomAutoComplete({ name, label, options = [], placeholder = "", className = "", required = true, mode = false, allowNew = false, ...props }) {
  const selectProps = allowNew
    ? { mode: 'tags', maxCount: 1, filterOption: true, optionFilterProp: 'label' }
    : {
      multiple: true,
      maxCount: 2,
      filterOption: (inputValue, option) =>
        option.label.toLowerCase().includes(inputValue.toLowerCase()),
    };

  return (
    <Form.Item
      name={name}
      label={label}
      className='w-full'
      rules={[
        { required: required, message: `Please input the ${label}!` },
      ]}
    >
      <Select
        showSearch
        options={options}
        placeholder={placeholder}
        className={className}
        {...selectProps}
        {...props}
      />
    </Form.Item>
  )
}

export default CustomAutoComplete;
