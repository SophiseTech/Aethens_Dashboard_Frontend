import { Select, Table } from 'antd'
import dayjs from 'dayjs'
import React from 'react'
import useFtpLogs from '@hooks/useFtpLogs'
import { LOG_EVENT_LABELS } from '../ftpStatus'

const EVENT_OPTIONS = Object.entries(LOG_EVENT_LABELS).map(([value, label]) => ({ value, label }))

// Admin-only event log. Every FTP step lands here, including reminders the job sends.
function LogsTab() {
  const { logs, loading, filters, setFilters, page, setPage } = useFtpLogs()

  const columns = [
    { title: 'When', dataIndex: 'at', width: 160, render: (v) => dayjs(v).format('DD MMM YYYY, HH:mm') },
    { title: 'Event', dataIndex: 'event', render: (v) => LOG_EVENT_LABELS[v] || v },
    { title: 'Faculty', render: (_, r) => r.faculty_id?.username || '-' },
    { title: 'By', render: (_, r) => r.actorRole || 'system' },
    {
      title: 'Details',
      dataIndex: 'meta',
      render: (meta) => {
        if (!meta || Object.keys(meta).length === 0) return '-'
        return <code className="text-xs">{JSON.stringify(meta)}</code>
      },
    },
  ]

  return (
    <>
      <div className="mb-3">
        <Select
          allowClear
          placeholder="All events"
          style={{ minWidth: 220 }}
          options={EVENT_OPTIONS}
          value={filters.event}
          onChange={(event) => { setFilters({ ...filters, event }); setPage(1) }}
        />
      </div>
      <Table
        rowKey="_id"
        size="small"
        columns={columns}
        dataSource={logs.rows}
        loading={loading}
        pagination={{ current: page, pageSize: logs.limit, total: logs.total, onChange: setPage, showSizeChanger: false }}
      />
    </>
  )
}

export default LogsTab
