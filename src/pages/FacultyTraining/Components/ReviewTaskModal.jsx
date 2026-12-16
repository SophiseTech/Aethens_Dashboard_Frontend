import CustomForm from '@components/form/CustomForm'
import CustomSelect from '@components/form/CustomSelect'
import CustomSubmit from '@components/form/CustomSubmit'
import CustomTextArea from '@components/form/CustomTextArea'
import { REVIEWER_ROLE_LABELS } from './ftpStatus'
import { Form, Modal, Tag } from 'antd'
import React, { useState } from 'react'

const DECISIONS = [
  { label: 'Approve', value: 'approve' },
  { label: 'Reject (send back for rework)', value: 'reject' },
]

// Reviewer decision on one submission. A comment is required when rejecting (the server also checks).
function ReviewTaskModal({ task, open, onClose, onReview }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const last = task?.submissions?.[task.submissions.length - 1]

  const handleFinish = async (values) => {
    if (values.decision === 'reject' && !values.comment?.trim()) {
      form.setFields([{ name: 'comment', errors: ['Add a comment explaining what to fix'] }])
      return false
    }
    setSubmitting(true)
    try {
      const ok = await onReview(task._id, { decision: values.decision, comment: values.comment || '' })
      if (ok) onClose()
      return ok
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      title={task ? `Review Day ${task.dayNo}: ${task.title}` : 'Review'}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      {task?.reviewerRoles?.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1 text-sm">
          <span className="mr-1">Sign-off:</span>
          {task.reviewerRoles.map((role) => (
            <Tag key={role} color={task.signedReviewRoles?.includes(role) ? 'green' : 'default'}>
              {REVIEWER_ROLE_LABELS[role] || role}{task.signedReviewRoles?.includes(role) ? ' ✓' : ''}
            </Tag>
          ))}
        </div>
      )}
      {last && (
        <div className="mb-3 text-sm">
          <div><strong>Faculty:</strong> {task.faculty_id?.username || '-'}</div>
          {last.note && <div><strong>Note:</strong> {last.note}</div>}
          {last.attachments?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {last.attachments.map((file, i) => (
                <a key={i} href={file.fileUrl} target="_blank" rel="noreferrer">
                  <img src={file.fileUrl} alt={file.fileName} className="h-24 w-24 object-cover rounded" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
      <CustomForm form={form} action={handleFinish} initialValues={{ decision: 'approve' }}>
        <CustomSelect name="decision" label="Decision" options={DECISIONS} />
        <CustomTextArea name="comment" label="Comment" required={false} placeholder="Required when rejecting" />
        <CustomSubmit label="Save decision" loading={submitting} />
      </CustomForm>
    </Modal>
  )
}

export default ReviewTaskModal
