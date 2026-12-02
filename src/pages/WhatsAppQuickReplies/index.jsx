import { Button, Popconfirm, Space, Switch, Table, Typography } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import Title from "@components/layouts/Title";
import useWhatsAppQuickReplies from "@hooks/useWhatsAppQuickReplies";
import QuickReplyForm from "./QuickReplyForm";

const { Text } = Typography;

// Admin page: canned replies staff insert in the WhatsApp inbox by typing "/"
export default function WhatsAppQuickReplies() {
  const qr = useWhatsAppQuickReplies();

  const columns = [
    { title: "Shortcut", dataIndex: "shortcut", key: "shortcut", width: 160, render: (v) => <Text code>/{v}</Text> },
    { title: "Title", dataIndex: "title", key: "title", width: 220 },
    {
      title: "Message",
      dataIndex: "body",
      key: "body",
      render: (v) => <Text type="secondary" ellipsis={{ tooltip: v }} style={{ maxWidth: 420 }}>{v}</Text>,
    },
    {
      title: "Active",
      dataIndex: "isActive",
      key: "isActive",
      width: 90,
      render: (v, record) => <Switch size="small" checked={v} onChange={(checked) => qr.toggleActive(record, checked)} />,
    },
    {
      title: "Actions",
      key: "actions",
      width: 110,
      render: (_v, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => qr.openEditor(record)} />
          <Popconfirm title={`Delete /${record.shortcut}?`} onConfirm={() => qr.remove(record._id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Title title="WhatsApp Quick Replies">
      <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Text type="secondary" className="text-sm">
          In the WhatsApp inbox, type <Text code>/</Text> at the start of a reply (24-hour window only) to insert one of these.
        </Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => qr.openEditor(null)}>
          New Quick Reply
        </Button>
      </div>
      <Table
        rowKey="_id"
        size="small"
        loading={qr.loading}
        dataSource={qr.quickReplies}
        columns={columns}
        scroll={{ x: 800 }}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
      />
      <QuickReplyForm
        open={qr.modalOpen}
        selected={qr.selected}
        saving={qr.saving}
        onSave={qr.save}
        onClose={qr.closeEditor}
      />
      </div>
    </Title>
  );
}
