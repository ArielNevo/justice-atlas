import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ONBOARDING_EVENT, openOnboarding } from '../lib/onboarding';

const open = () => openOnboarding('agent');

function BotFace() {
  return (
    <svg className="gb-face" viewBox="0 0 64 64" aria-hidden>
      <line x1="32" y1="6" x2="32" y2="15" stroke="#102a43" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="6" r="4" fill="#b5534b" />
      <rect x="4" y="28" width="7" height="14" rx="3.5" fill="#2459a6" />
      <rect x="53" y="28" width="7" height="14" rx="3.5" fill="#2459a6" />
      <rect x="9" y="15" width="46" height="38" rx="14" fill="#fffdf8" stroke="#102a43" strokeWidth="3" />
      <rect x="16" y="23" width="32" height="19" rx="9.5" fill="#102a43" />
      <g className="gb-eyes" fill="#f4bf36">
        <circle cx="25.5" cy="32.5" r="3.6" />
        <circle cx="38.5" cy="32.5" r="3.6" />
      </g>
      <path d="M27 47.5q5 3.4 10 0" fill="none" stroke="#102a43" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** הבוט בדף הפתיחה: לחיצה פותחת את סרטון ההתמצאות של אריאל. הסרטון לא מתחיל לבד.
 *  בראש הדף הוא יושב ליד הכותרת, וכשגוללים הלאה נשאר אייקון קטן בפינה. */
export default function GuideBot() {
  const ref = useRef<HTMLButtonElement>(null);
  const [away, setAway] = useState(false);
  const [panel, setPanel] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    // כשחלון ההסבר פתוח הוא יושב באותה פינה, ולכן האייקון מפנה לו מקום
    const onOpen = (e: Event) => (e as CustomEvent<string>).detail === 'agent' && setPanel(true);
    const onClose = () => setPanel(false);
    window.addEventListener(ONBOARDING_EVENT, onOpen);
    window.addEventListener('atlas:agent-closed', onClose);
    return () => {
      io.disconnect();
      window.removeEventListener(ONBOARDING_EVENT, onOpen);
      window.removeEventListener('atlas:agent-closed', onClose);
    };
  }, []);
  return (
    <>
      <button type="button" className="guide-bot" ref={ref} onClick={open}>
        <BotFace />
        <span className="gb-text">
          <b>פעם ראשונה כאן?</b>
          <span>סרטון קצר של אריאל: איך מתמצאים באתר</span>
        </span>
      </button>
      {away &&
        !panel &&
        createPortal(
          <button type="button" className="guide-bot corner" onClick={open} aria-label="סרטון קצר של אריאל: איך מתמצאים באתר" title="איך מתמצאים באתר">
            <BotFace />
          </button>,
          document.body,
        )}
    </>
  );
}
