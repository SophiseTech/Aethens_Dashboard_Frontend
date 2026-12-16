import CustomDatePicker from '@components/form/CustomDatePicker'
import CustomForm from '@components/form/CustomForm'
import CustomSubmit from '@components/form/CustomSubmit'
import { Form, Modal } from 'antd'
import React, { useState } from 'react'

// Manager/admin sets the start date. Day 1 is due on that working day.
function StartProgramModal({ row, open, onClose, onStart }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)

  const handleFinish = async (values) => {
    const startDate = values.startDate?.format('YYYY-MM-DD')
    setSubmitting(true)
    try {
      const ok = await onStart(row.faculty?._id, startDate)
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      title={row ? `Start training for ${row.faculty?.username || 'faculty'}` : 'Start training'}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <CustomForm form={form} action={handleFinish}>
        <CustomDatePicker name="startDate" label="Start date" />
        <CustomSubmit label="Start training" loading={submitting} />
      </CustomForm>
    </Modal>
  )
}

export default StartProgramModal
