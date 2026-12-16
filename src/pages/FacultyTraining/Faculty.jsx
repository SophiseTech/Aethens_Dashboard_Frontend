import Title from '@components/layouts/Title'
import useFacultyTraining from '@hooks/useFacultyTraining'
import { Button, Empty, Segmented } from 'antd'
import React, { useState } from 'react'
import FtpHero from './Components/FtpHero'
import FtpStatsStrip from './Components/FtpStatsStrip'
import FtpWeekSection from './Components/FtpWeekSection'
import SubmitTaskModal from './Components/SubmitTaskModal'

const FILTER_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Rework', value: 'rework' },
]

// Faculty's own Training Programme: progress and next task at the top, tasks grouped by week below.
function FacultyTraining() {
  const {
    program, weeks, nextTask, counts, loading, filter, setFilter, submitTask,
    hiddenWeekCount, showAll, setShowAll, canToggleWeeks,
  } = useFacultyTraining()
  const [submitting, setSubmitting] = useState(null)

  if (!loading && !program) {
    return (
      <Title title="My Training">
        <Empty description="Your training has not been started yet. Your manager will start it." />
      </Title>
    )
  }

  return (
    <Title title="My Training">
      <div className="flex flex-col gap-3">
        <FtpHero program={program} counts={counts} nextTask={nextTask} onSubmitNext={setSubmitting} />
        <FtpStatsStrip counts={counts} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented options={FILTER_OPTIONS} value={filter} onChange={setFilter} />
        </div>

        {weeks.length === 0 && !loading && <Empty description="No tasks match this filter." />}
        {weeks.map((w) => (
          <FtpWeekSection key={w.week} week={w.week} items={w.items} done={w.done} onSubmit={setSubmitting} />
        ))}

        {canToggleWeeks && (
          <div className="flex justify-center">
            <Button
              type="link"
              onClick={() => setShowAll(!showAll)}
              style={{ color: '#1677ff', textDecoration: 'underline dashed', textUnderlineOffset: 4 }}
            >
              {showAll ? 'Show current week only' : `Show all weeks${hiddenWeekCount ? ` (${hiddenWeekCount} hidden)` : ''}`}
            </Button>
          </div>
        )}
      </div>

      <SubmitTaskModal task={submitting} open={!!submitting} onClose={() => setSubmitting(null)} onSubmit={submitTask} />
    </Title>
  )
}

export default FacultyTraining
