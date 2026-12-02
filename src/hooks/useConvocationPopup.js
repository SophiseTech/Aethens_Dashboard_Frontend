import userStore from '@stores/UserStore';

// Shown after every login until the end of 6 Dec 2026 (IST).
const SHOW_UNTIL = new Date('2026-12-07T00:00:00+05:30');

export default function useConvocationPopup() {
  const open = userStore((s) => s.convocationPopupOpen);
  const close = userStore((s) => s.closeConvocationPopup);
  const expired = Date.now() >= SHOW_UNTIL.getTime();

  return { open: open && !expired, close };
}
