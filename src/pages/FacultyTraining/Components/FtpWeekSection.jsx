import React from 'react'
import FtpTaskCard from './FtpTaskCard'

// One week of tasks: a slim header with done/total, then the task cards in a responsive grid.
function FtpWeekSection({ week, items, done, onSubmit }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h3 className="m-0 text-sm font-semibold text-gray-700">Week {week}</h3>
        <span className="text-xs text-gray-500">{done} / {items.length} done</span>
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {items.map((task) => (
          <FtpTaskCard key={task._id} task={task} onSubmit={onSubmit} />
        ))}
      </div>
    </section>
  )
}

export default FtpWeekSection
