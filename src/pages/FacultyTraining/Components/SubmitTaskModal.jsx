import CustomFileUpload from '@components/form/CustomFileUpload'
import CustomForm from '@components/form/CustomForm'
import CustomSubmit from '@components/form/CustomSubmit'
import CustomTextArea from '@components/form/CustomTextArea'
import { Form, Modal } from 'antd'
import React, { useState } from 'react'

// Faculty submits a task: a note and/or pictures. Handlers come from the page's hook.
function SubmitTaskModal({ task, open, onClose, onSubmit }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)

  const handleFinish = async (values) => {
    const attachments = (values.upload || [])
      .filter((file) => file.response)
      .map((file) => ({
        fileUrl: file.response,
        fileName: file.name,
        fileType: file.type?.split('/').pop() || '',
        fileSize: String(file.size || ''),
      }))
    setSubmitting(true)
    try {
      const ok = await onSubmit(task._id, { note: values.note || '', attachments })
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      title={task ? `Submit Day ${task.dayNo}: ${task.title}` : 'Submit'}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <CustomForm form={form} action={handleFinish}>
        <CustomTextArea name="note" label="Note" required={false} placeholder="What did you do?" />
        <CustomFileUpload
          name="upload"
          label="Photo"
          maxCount={3}
          multiple
          form={form}
          path="uploads/ftp"
          required={Boolean(task?.requiresUpload)}
        />
        <CustomSubmit label="Submit for review" loading={submitting} />
      </CustomForm>
    </Modal>
  )
}

export default SubmitTaskModal
