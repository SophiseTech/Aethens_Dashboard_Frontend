import { PhoneOutlined } from '@ant-design/icons';
import { Card, Typography } from 'antd';

const { Text } = Typography;

// Tap-to-call box for the student's enrolled center. Renders nothing without a phone number.
function CenterSupportBox({ contact }) {
  const phone = contact?.phoneNo;
  if (!phone) return null;

  return (
    <Card size="small" hoverable className="mb-4" bodyStyle={{ padding: '16px' }}>
      <a href={`tel:${phone.replace(/\s+/g, '')}`} className="flex items-center gap-3">
        <PhoneOutlined className="text-xl text-blue-600" />
        <div>
          <Text strong className="block">Call your center</Text>
          <Text type="secondary" className="text-sm">
            {contact.center_name ? `${contact.center_name} · ` : ''}{phone}
          </Text>
        </div>
      </a>
    </Card>
  );
}

export default CenterSupportBox;
