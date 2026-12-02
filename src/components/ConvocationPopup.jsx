// Temporary convocation banner (2026). Self-contained: no store or hook dependencies.
// Mounted only on the dashboard page. To remove: delete this file, public/convocation/,
// and the two lines marked "convocation" in pages/Dashboard/index.jsx.
import { useEffect, useState } from 'react';
import { Modal } from 'antd';

// Shown until the end of 6 Dec 2026 (IST).
const SHOW_UNTIL = new Date('2026-12-07T00:00:00+05:30');
const ALT = 'School of Athens Convocation Ceremony 2026 - 6 December, 9:00 AM, Ecumenical Christian Centre, Whitefield';

export default function ConvocationPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (Date.now() < SHOW_UNTIL.getTime()) setOpen(true);
  }, []);

  return (
    <Modal
      open={open}
      onCancel={() => setOpen(false)}
      footer={null}
      centered
      width="auto"
      style={{ maxWidth: '95vw' }}
      styles={{ body: { padding: 0 } }}
    >
      {/* Portrait poster on small screens, landscape on desktop (lg = 1024px, same as DESKTOP_QUERY) */}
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
