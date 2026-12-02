import { Modal } from 'antd';
import useConvocationPopup from '@hooks/useConvocationPopup';

const ALT = 'School of Athens Convocation Ceremony 2026 - 6 December, 9:00 AM, Ecumenical Christian Centre, Whitefield';

// Portrait poster on small screens, landscape on desktop (lg = 1024px, same as DESKTOP_QUERY).
export default function ConvocationPopup() {
  const { open, close } = useConvocationPopup();

  return (
    <Modal
      open={open}
      onCancel={close}
      footer={null}
      centered
      destroyOnClose
      width="auto"
      style={{ maxWidth: '95vw' }}
      styles={{ body: { padding: 0 } }}
      closable
      maskClosable
    >
      <img
        src="/convocation/portrait.jpeg"
        alt={ALT}
        className="block h-auto max-h-[85vh] w-auto max-w-[90vw] rounded-lg lg:hidden"
      />
      <img
        src="/convocation/landscape.jpeg"
        alt={ALT}
        className="hidden h-auto max-h-[85vh] w-auto max-w-[90vw] rounded-lg lg:block"
      />
    </Modal>
  );
}
