import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Gate from './components/Gate';
import { forgetCode } from './lib/crypto';
import type { Atlas } from './lib/types';

const loadAtlasApp = () => import('./AtlasApp');
const AtlasApp = lazy(loadAtlasApp);

export default function App() {
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const onUnlock = useCallback((a: Atlas) => setAtlas(a), []);
  const lock = useCallback(() => {
    forgetCode();
    setAtlas(null);
    window.location.hash = '';
  }, []);

  // טעינה מוקדמת של האטלס בזמן שהמשתמש מקליד את הקוד, אחרי ששער הכניסה כבר מוצג
  useEffect(() => {
    const go = () => setTimeout(() => void loadAtlasApp(), 1200);
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
  }, []);

  if (!atlas) return <Gate onUnlock={onUnlock} />;
  return (
    <Suspense fallback={<div className="boot" role="status">טוען את האטלס…</div>}>
      <AtlasApp atlas={atlas} lock={lock} />
    </Suspense>
  );
}
