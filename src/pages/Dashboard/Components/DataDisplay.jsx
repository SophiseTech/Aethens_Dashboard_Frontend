import { InfoCircleOutlined } from '@ant-design/icons'
import { Card, Flex, Statistic, Tooltip } from 'antd'
import React from 'react'

// tooltip (optional): explanation shown on an info icon next to the title
function DataDisplay({ count, title, styles = {}, prefix, suffix, precision = 0, icon, loading, tooltip }) {
  return (
    <Card bordered={false} className='border border-border w-full'>
      <Flex align='center' gap={16} justify='space-between'>
        <div className="flex-1 min-w-0">
          <Statistic
            title={
              <p className='text-gray-500 font-bold'>
                {title}
                {tooltip && (
                  <Tooltip title={tooltip}>
                    <InfoCircleOutlined className='ml-1 text-xs text-gray-400 cursor-help' />
                  </Tooltip>
                )}
              </p>
            }
            value={count}
            precision={precision}
            valueStyle={{ fontSize: 32, fontWeight: "bolder", whiteSpace: "nowrap", ...styles }}
            prefix={prefix}
            suffix={suffix}
            loading={loading}
          />
        </div>
        <div className='bg-primary p-2 rounded-lg flex flex-shrink-0'>
          {icon}
        </div>
      </Flex>
    </Card>
  )
}

export default DataDisplay
