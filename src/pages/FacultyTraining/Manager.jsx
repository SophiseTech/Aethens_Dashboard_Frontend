import Title from '@components/layouts/Title'
import centersStore from '@stores/CentersStore'
import userStore from '@stores/UserStore'
import { Tabs } from 'antd'
import React from 'react'
import { useStore } from 'zustand'
import FlagsTab from './Components/tabs/FlagsTab'
import LogsTab from './Components/tabs/LogsTab'
import ReviewQueueTab from './Components/tabs/ReviewQueueTab'
import TeamTab from './Components/tabs/TeamTab'
import TemplatesTab from './Components/tabs/TemplatesTab'

// Manager / admin view of the Training Programme. Admin sees every centre and the logs and templates.
function ManagerFacultyTraining() {
  const { user } = useStore(userStore)
  const { selectedCenter } = useStore(centersStore)
  const isAdmin = user.role === 'admin'
  const canPickCentre = isAdmin || user.role === 'academic_manager'
  // Admin and academic manager can pick a centre; "all" and no selection mean every centre.
  const centerId = canPickCentre
    ? (selectedCenter && selectedCenter !== 'all' ? selectedCenter : undefined)
    : user.center_id

  const items = [
    { key: 'review', label: 'Review queue', children: <ReviewQueueTab isAdmin={isAdmin} /> },
    { key: 'team', label: 'Team progress', children: <TeamTab centerId={centerId} /> },
    { key: 'flags', label: 'Flags', children: <FlagsTab centerId={centerId} isAdmin={isAdmin} /> },
    ...(isAdmin ? [
      { key: 'logs', label: 'Logs', children: <LogsTab /> },
      { key: 'templates', label: 'Tasks', children: <TemplatesTab /> },
    ] : []),
  ]

  return (
    <Title title="Faculty Training">
      <Tabs items={items} defaultActiveKey="review" destroyInactiveTabPane />
    </Title>
  )
}

export default ManagerFacultyTraining
