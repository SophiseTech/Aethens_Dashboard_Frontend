import { Button, Progress } from 'antd'
import dayjs from 'dayjs'
import React from 'react'
import { PROGRAM_STATUS } from './ftpStatus'

// Top of the faculty page: overall progress and the next task to work on.
function FtpHero({ program, counts, nextTask, onSubmitNext }) {
  const c = counts || {}
  const canSubmit = nextTask && ['pending', 'rework'].includes(nextTask.status)

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-solid border-gray-200 bg-white p-4 shadow-sm">
      <Progress
        type="circle"
        percent={c.progressPct || 0}
        size={84}
        strokeColor="#3f5b2a"
      />
      <div className="flex min-w-[220px] flex-1 flex-col gap-1">
        <div className="text-xs uppercase tracking-wide text-gray-500">
          {PROGRAM_STATUS[program?.status]?.label}
          {program?.startDate ? ` · started ${dayjs(program.startDate).format('DD MMM YYYY')}` : ''}
        </div>
        {nextTask ? (
          <>
            <div className="text-base font-semibold text-gray-900">
              Next: Day {nextTask.dayNo} · {nextTask.title}
            </div>
            <div className={`text-sm ${nextTask.isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
              {nextTask.isOverdue ? 'Overdue since ' : 'Due '}
              {dayjs(nextTask.dueDate).format('DD MMM YYYY')}
              {nextTask.status === 'rework' ? ' · needs rework' : ''}
            </div>
          </>
        ) : (
          <div className="text-base font-semibold text-green-700">All tasks are done.</div>
        )}
      </div>
      {canSubmit && (
        <Button type="primary" onClick={() => onSubmitNext(nextTask)}>
          {nextTask.status === 'rework' ? 'Resubmit' : 'Submit'} Day {nextTask.dayNo}
        </Button>
      )}
    </div>
  )
}

export default FtpHero
