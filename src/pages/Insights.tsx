import { useMemo } from 'react';
import { useAtlas } from '../lib/data';
import { useDocTitle } from '../lib/hooks';
import { InsightCard, LensHead, NextSteps } from '../components/Depth';
import { usePerspective } from '../lib/perspective';

/** כל התובנות במקום אחד. כשנבחרה נקודת מבט, התובנות שמתאימות לה מוצגות ראשונות. */
export default function Insights() {
  useDocTitle('תובנות');
  const { atlas } = useAtlas();
  const { id, perspective } = usePerspective();
  const list = useMemo(() => {
    if (!id) return atlas.insights;
    return [...atlas.insights].sort((a, b) => Number(b.audience.includes(id)) - Number(a.audience.includes(id)));
  }, [atlas, id]);
  return (
    <div className="wrap">
      <LensHead
        path="/insights"
        lede={
          perspective
            ? `התובנות שמתאימות לנקודת המבט "${perspective.name}" מוצגות ראשונות. כל כותרת היא נתון אחד, ואפשר להעמיק בכל אחת.`
            : 'כל כותרת היא נתון אחד. ההסתייגות נמצאת מאחורי ה-ⓘ, והפירוט מאחורי "להעמיק".'
        }
      />
      <div className="insights-grid">
        {list.map((i) => (
          <div key={i.id} id={i.id} className="anchor">
            <InsightCard i={i} />
          </div>
        ))}
      </div>
      <NextSteps />
    </div>
  );
}
