import CustomForm from '@components/form/CustomForm'
import CustomInput from '@components/form/CustomInput'
import CustomSelect from '@components/form/CustomSelect'
import CustomSubmit from '@components/form/CustomSubmit'
import CustomSwitch from '@components/form/CustomSwitch'
import CustomTextArea from '@components/form/CustomTextArea'
import { Form, Modal } from 'antd'
import React, { useEffect, useState } from 'react'
import { REVIEWER_ROLE_LABELS } from './ftpStatus'

const ROLE_OPTIONS = Object.entries(REVIEWER_ROLE_LABELS).map(([value, label]) => ({ value, label }))

// Admin edits one master task. Programmes already started keep their own copy.
function TemplateModal({ template, open, onClose, onSave }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open && template) {
      form.setFieldsValue({
        title: template.title,
        description: template.description,
        durationDays: template.durationDays,
        reviewerRoles: template.reviewerRoles,
        requiresUpload: template.requiresUpload,
        active: template.active,
      })
    }
  }, [open, template, form])

  const handleFinish = async (values) => {
    setSubmitting(true)
    try {
      const ok = await onSave(template._id, {
        ...values,
        durationDays: Number(values.durationDays) || 1,
      })
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} title={template ? `Edit Day ${template.dayNo}` : 'Edit task'} onCancel={onClose} footer={null} destroyOnClose>
      <CustomForm form={form} action={handleFinish} resetOnFinish={false}>
        <CustomInput name="title" label="Title" />
        <CustomTextArea name="description" label="Description" required={false} />
        <CustomInput name="durationDays" label="Duration (working days)" type="number" />
        <CustomSelect name="reviewerRoles" label="Reviewers" mode="multiple" options={ROLE_OPTIONS} />
        <CustomSwitch name="requiresUpload" label="Needs a picture upload" />
        <CustomSwitch name="active" label="Active" />
        <CustomSubmit label="Save task" loading={submitting} />
      </CustomForm>
    </Modal>
  )
}

export default TemplateModal
