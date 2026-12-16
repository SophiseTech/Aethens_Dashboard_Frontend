import CustomForm from '@components/form/CustomForm'
import CustomSubmit from '@components/form/CustomSubmit'
import CustomTextArea from '@components/form/CustomTextArea'
import { Form, Modal } from 'antd'
import React, { useState } from 'react'

// Admin skips a task with a reason. The faculty is notified and the task stops counting as overdue.
function SkipTaskModal({ task, open, onClose, onSkip }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)

  const handleFinish = async (values) => {
    setSubmitting(true)
    try {
      const ok = await onSkip(task._id, values.reason)
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      title={task ? `Skip Day ${task.dayNo}: ${task.title}` : 'Skip task'}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <CustomForm form={form} action={handleFinish}>
        <CustomTextArea name="reason" label="Reason for skipping" placeholder="Why is this task skipped?" />
        <CustomSubmit label="Skip task" loading={submitting} />
      </CustomForm>
    </Modal>
  )
}

export default SkipTaskModal
