import { Button, Flex, Input } from 'antd'
import React, { useState } from 'react'
import useFtpReviewQueue from '@hooks/useFtpReviewQueue'
import ReviewTaskModal from '../ReviewTaskModal'
import SkipTaskModal from '../SkipTaskModal'
import TaskTable, { ActionButton } from '../TaskTable'

// Submissions waiting for this reviewer. Admin also gets Skip.
function ReviewQueueTab({ isAdmin }) {
  const { queue, loading, search, setSearch, review, skip } = useFtpReviewQueue()
  const [reviewing, setReviewing] = useState(null)
  const [skipping, setSkipping] = useState(null)

  return (
    <>
      <Flex className="mb-3">
        <Input.Search
          placeholder="Search by faculty name"
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 280 }}
        />
      </Flex>
      <TaskTable
        tasks={queue}
        loading={loading}
        showFaculty
        renderActions={(t) => (
          <Flex gap={6}>
            <Button size="small" type="primary" onClick={() => setReviewing(t)}>Review</Button>
            {isAdmin && <ActionButton onClick={() => setSkipping(t)} danger>Skip</ActionButton>}
          </Flex>
        )}
      />
      <ReviewTaskModal task={reviewing} open={!!reviewing} onClose={() => setReviewing(null)} onReview={review} />
      <SkipTaskModal task={skipping} open={!!skipping} onClose={() => setSkipping(null)} onSkip={skip} />
    </>
  )
}

export default ReviewQueueTab
