import { Flex, Segmented, Table } from 'antd'
import React, { useState } from 'react'
import useFtpFlags from '@hooks/useFtpFlags'
import SkipTaskModal from '../SkipTaskModal'
import TaskTable, { ActionButton } from '../TaskTable'

const FLAG_OPTIONS = [
  { label: 'Training overdue', value: 'training_overdue' },
  { label: 'Review pending', value: 'review_pending' },
  { label: 'Not started', value: 'not_started' },
]

// Escalation view. Overdue and review-pending rows are tasks; not-started rows are faculty.
function FlagsTab({ centerId, isAdmin }) {
  const [type, setType] = useState('training_overdue')
  const { flags, loading, skip, revert } = useFtpFlags(type, centerId)
  const [skipping, setSkipping] = useState(null)

  const actions = (t) => (isAdmin ? (
    <Flex gap={6}>
      {t.status === 'skipped'
        ? <ActionButton onClick={() => revert(t._id)}>Revert skip</ActionButton>
        : <ActionButton onClick={() => setSkipping(t)} danger>Skip</ActionButton>}
    </Flex>
  ) : null)

  return (
    <>
      <Flex justify="space-between" className="mb-3 flex-wrap gap-2">
        <Segmented options={FLAG_OPTIONS} value={type} onChange={setType} />
      </Flex>
      {type === 'not_started' ? (
        <Table
          rowKey="programId"
          size="small"
          loading={loading}
          dataSource={flags}
          columns={[
            { title: 'Faculty', render: (_, r) => r.faculty?.username || '-' },
            { title: 'Joined', dataIndex: 'joinedAt', render: (v) => (v ? new Date(v).toLocaleDateString('en-IN') : '-') },
          ]}
        />
      ) : (
        <TaskTable tasks={flags} loading={loading} showFaculty renderActions={actions} />
      )}
      <SkipTaskModal task={skipping} open={!!skipping} onClose={() => setSkipping(null)} onSkip={skip} />
    </>
  )
}

export default FlagsTab
