import { Button, Table, Tag } from 'antd'
import React, { useState } from 'react'
import useFtpTemplates from '@hooks/useFtpTemplates'
import TemplateModal from '../TemplateModal'
import { REVIEWER_ROLE_LABELS } from '../ftpStatus'

// Admin edits the master task list. Running programmes keep their own copy of each task.
function TemplatesTab() {
  const { templates, loading, updateTemplate } = useFtpTemplates()
  const [editing, setEditing] = useState(null)

  const columns = [
    { title: 'Day', dataIndex: 'dayNo', width: 70 },
    { title: 'Week', dataIndex: 'week', width: 70 },
    { title: 'Task', dataIndex: 'title' },
    { title: 'Days', dataIndex: 'durationDays', width: 70 },
    { title: 'Upload', dataIndex: 'requiresUpload', width: 90, render: (v) => (v ? 'Yes' : 'No') },
    {
      title: 'Reviewers',
      dataIndex: 'reviewerRoles',
      render: (roles) => roles?.map((r) => <Tag key={r}>{REVIEWER_ROLE_LABELS[r] || r}</Tag>),
    },
    { title: 'Active', dataIndex: 'active', width: 80, render: (v) => (v ? <Tag color="green">Yes</Tag> : <Tag>No</Tag>) },
    { title: '', width: 80, render: (_, t) => <Button size="small" onClick={() => setEditing(t)}>Edit</Button> },
  ]

  return (
    <>
      <Table rowKey="_id" size="small" columns={columns} dataSource={templates} loading={loading} pagination={{ pageSize: 30 }} />
      <TemplateModal template={editing} open={!!editing} onClose={() => setEditing(null)} onSave={updateTemplate} />
    </>
  )
}

export default TemplatesTab
