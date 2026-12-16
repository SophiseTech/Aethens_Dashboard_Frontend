import { Button, Flex, Input, Progress, Table, Tag } from 'antd'
import React, { useState } from 'react'
import useFtpTeam from '@hooks/useFtpTeam'
import StartProgramModal from '../StartProgramModal'
import AssignFacultyModal from '../AssignFacultyModal'
import { PROGRAM_STATUS } from '../ftpStatus'

// Each faculty's progress for the centre. Not-started programmes get a Start action.
function TeamTab({ centerId }) {
  const { overview, assignable, search, setSearch, loading, startProgram, assign } = useFtpTeam(centerId)
  const [starting, setStarting] = useState(null)
  const [assigning, setAssigning] = useState(false)

  const columns = [
    { title: 'Faculty', render: (_, r) => r.faculty?.username || '-' },
    {
      title: 'Programme',
      dataIndex: 'status',
      render: (value) => <Tag color={PROGRAM_STATUS[value]?.color}>{PROGRAM_STATUS[value]?.label || value}</Tag>,
    },
    { title: 'Start date', dataIndex: 'startDate', render: (v) => v || '-' },
    { title: 'Progress', render: (_, r) => <Progress percent={r.progressPct} size="small" style={{ minWidth: 140 }} /> },
    { title: 'Overdue', dataIndex: 'overdue' },
    { title: 'Review late', dataIndex: 'reviewOverdue' },
    { title: 'In review', dataIndex: 'submitted' },
    { title: 'Rework', dataIndex: 'rework' },
    {
      title: '',
      render: (_, r) => (r.status === 'not_started'
        ? <Button size="small" type="primary" onClick={() => setStarting(r)}>Start</Button>
        : null),
    },
  ]

  return (
    <>
      <Flex justify="space-between" gap={12} wrap className="mb-3">
        <Input.Search
          placeholder="Search by faculty name"
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 280 }}
        />
        <Button type="primary" onClick={() => setAssigning(true)}>Assign faculty</Button>
      </Flex>
      <Table rowKey="programId" size="small" columns={columns} dataSource={overview} loading={loading} pagination={{ pageSize: 20 }} />
      <AssignFacultyModal open={assigning} onClose={() => setAssigning(false)} faculty={assignable} onAssign={assign} />
      <StartProgramModal row={starting} open={!!starting} onClose={() => setStarting(null)} onStart={startProgram} />
    </>
  )
}

export default TeamTab
