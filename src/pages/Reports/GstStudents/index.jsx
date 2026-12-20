import { useEffect } from 'react';
import { Card, Table, Typography, Tag } from 'antd';
import Title from '@components/layouts/Title';
import useReports from '@hooks/useReports';

const { Text } = Typography;

const columns = [
  { title: 'Admission Number', dataIndex: 'admissionNumber', key: 'admissionNumber', render: (v) => v || '-' },
  { title: 'Name', dataIndex: 'username', key: 'username' },
  { title: 'Phone', dataIndex: 'phone', key: 'phone', render: (v) => v || '-' },
  { title: 'Center', dataIndex: 'centerName', key: 'centerName', render: (v) => v || '-' },
  { title: 'Course', dataIndex: 'courseName', key: 'courseName', render: (v) => v || '-' },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status) => <Tag color={status === 'active' ? 'green' : 'red'}>{status}</Tag>,
  },
  { title: 'GSTIN', dataIndex: 'gstin', key: 'gstin', render: (v) => v || '-' },
  { title: 'Legal Name', dataIndex: 'legalName', key: 'legalName', render: (v) => v || '-' },
  { title: 'Address', dataIndex: 'address', key: 'address', render: (v) => v || '-' },
];

function GstStudentReports() {
  const {
    gstStudents,
    gstStudentsTotal,
    gstStudentsLoading,
    getGstStudentsReport,
  } = useReports();

  useEffect(() => {
    getGstStudentsReport();
  }, []);

  return (
    <Title title="GST Students">
      <Card title="Students with GST Enabled">
        <Text type="secondary">
          Students who have GST enabled on their record.
        </Text>
        <Text type="secondary" className="block mt-2 mb-2">
          {gstStudentsTotal} student{gstStudentsTotal === 1 ? '' : 's'}
        </Text>
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={gstStudents}
          loading={gstStudentsLoading}
          pagination={{ pageSize: 20 }}
          scroll={{ x: true }}
        />
      </Card>
    </Title>
  );
}

export default GstStudentReports;
