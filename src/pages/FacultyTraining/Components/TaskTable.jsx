import { Button, Flex, Space, Table, Tag } from 'antd'
import dayjs from 'dayjs'
import React from 'react'
import { TASK_STATUS } from './ftpStatus'

// Shared task list. Presentational: the page passes the rows and any action renderer.
function TaskTable({ tasks, loading, showFaculty = false, renderActions, showReviewerNote = false }) {
  const columns = [
    ...(showFaculty ? [{
      title: 'Faculty',
      dataIndex: ['faculty_id', 'username'],
      render: (_, t) => t.faculty_id?.username || '-',
    }] : []),
    { title: 'Day', dataIndex: 'dayNo', width: 70 },
    { title: 'Task', dataIndex: 'title' },
    {
      title: 'Due',
      dataIndex: 'dueDate',
      width: 120,
      render: (value) => dayjs(value).format('DD MMM YYYY'),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 160,
      render: (_, t) => (
        <Space size={4} wrap>
          <Tag color={TASK_STATUS[t.status]?.color}>
            {t.status === 'submitted'
              ? `In review ${t.signedReviewRoles?.length || 0}/${t.reviewerRoles?.length || 0}`
              : (TASK_STATUS[t.status]?.label || t.status)}
          </Tag>
          {t.isOverdue && <Tag color="red">Overdue</Tag>}
          {t.isReviewOverdue && <Tag color="red">Review late</Tag>}
          {t.reworkCount > 0 && <Tag>Rework x{t.reworkCount}</Tag>}
        </Space>
      ),
    },
    ...(showReviewerNote ? [{
      title: 'Reviewer note',
      render: (_, t) => {
        const last = t.submissions?.[t.submissions.length - 1]
        return t.status === 'rework' && last?.comment ? last.comment : (t.status === 'skipped' ? t.skip?.reason : '-')
      },
    }] : []),
    ...(renderActions ? [{
      title: '',
      width: 200,
      render: (_, t) => <Flex justify="flex-end">{renderActions(t)}</Flex>,
    }] : []),
  ]

  return (
    <Table
      rowKey="_id"
      size="small"
      columns={columns}
      dataSource={tasks}
      loading={loading}
      pagination={{ pageSize: 20, hideOnSinglePage: true }}
      scroll={{ x: 'max-content' }}
    />
  )
}

export function ActionButton({ onClick, children, danger = false }) {
  return <Button size="small" danger={danger} onClick={onClick}>{children}</Button>
}

export default TaskTable
