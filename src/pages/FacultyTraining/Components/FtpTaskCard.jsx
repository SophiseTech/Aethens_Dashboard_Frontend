import { Button, Tag } from 'antd'
import dayjs from 'dayjs'
import React from 'react'
import { TASK_ACCENT, TASK_STATUS } from './ftpStatus'

// One training task as a card: status accent, due date, reviewer note and the next action.
function FtpTaskCard({ task, onSubmit }) {
  const open = ['pending', 'rework'].includes(task.status)
  const accent = task.isOverdue ? TASK_ACCENT.overdue : TASK_ACCENT[task.status]
  const lastSubmission = task.submissions?.[task.submissions.length - 1]
  const note = task.status === 'rework' ? lastSubmission?.comment : (task.status === 'skipped' ? task.skip?.reason : '')

  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-solid border-gray-200 bg-white p-3"
      style={{ borderLeft: `4px solid ${accent}` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-gray-500">Day {task.dayNo}</div>
          <div className="font-medium text-gray-900">{task.title}</div>
        </div>
        <Tag color={TASK_STATUS[task.status]?.color} className="m-0 shrink-0">
          {TASK_STATUS[task.status]?.label || task.status}
        </Tag>
      </div>

      {task.mentorLabel && (
        <div className="text-xs text-gray-600">Mentored by: {task.mentorLabel}</div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span>Due {dayjs(task.dueDate).format('DD MMM YYYY')}</span>
        {task.isOverdue && <Tag color="red" className="m-0">Overdue</Tag>}
        {task.isDueToday && <Tag color="blue" className="m-0">Due today</Tag>}
        {task.reworkCount > 0 && <Tag className="m-0">Rework x{task.reworkCount}</Tag>}
      </div>

      {note && (
        <div className="rounded bg-gray-50 px-2 py-1 text-xs text-gray-700">
          {task.status === 'rework' ? 'Reviewer: ' : 'Skipped: '}{note}
        </div>
      )}

      {open && (
        <div className="flex justify-end">
          <Button size="small" type={task.status === 'rework' ? 'default' : 'primary'} onClick={() => onSubmit(task)}>
            {task.status === 'rework' ? 'Resubmit' : 'Submit'}
          </Button>
        </div>
      )}
    </div>
  )
}

export default FtpTaskCard
