import CustomDatePicker from '@components/form/CustomDatePicker'
import CustomForm from '@components/form/CustomForm'
import CustomSelect from '@components/form/CustomSelect'
import CustomSubmit from '@components/form/CustomSubmit'
import { Form, Modal } from 'antd'
import React, { useState } from 'react'

// Manager/admin assigns the training programme to an existing faculty member and sets the start date.
function AssignFacultyModal({ open, onClose, faculty, onAssign }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const options = faculty.map((f) => ({ value: f._id, label: f.username || f._id }))

  const handleFinish = async (values) => {
    const startDate = values.startDate?.format('YYYY-MM-DD')
    setSubmitting(true)
    try {
      const ok = await onAssign(values.facultyId, startDate)
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} title="Assign training to faculty" onCancel={onClose} footer={null} destroyOnClose>
      {options.length === 0
        ? <p>All active faculty in this centre already have a training programme.</p>
        : (
          <CustomForm form={form} action={handleFinish}>
            <CustomSelect name="facultyId" label="Faculty" options={options} />
            <CustomDatePicker name="startDate" label="Start date" />
            <CustomSubmit label="Assign and start" loading={submitting} />
          </CustomForm>
        )}
    </Modal>
  )
}

export default AssignFacultyModal
