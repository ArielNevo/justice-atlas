import { useState } from 'react';

/** איור מצויר מתוך public/art. אם הקובץ חסר, נשאר רקע חם במקום תמונה שבורה. */
export default function Art({ name, alt, className, eager }: { name: string; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={'art-fallback ' + (className ?? '')} aria-hidden />;
  return (
    <img
      src={`${import.meta.env.BASE_URL}art/${name}.webp`}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export const AI_ART_NOTE = 'האיורים נוצרו בבינה מלאכותית (ChatGPT) בהשראת צילומים של קמפוס משרד המשפטים בירושלים.';
