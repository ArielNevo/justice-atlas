import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Perspective, PerspectiveId } from './types';
import { useAtlas } from './data';
import { getItem, KEYS, setItem } from './storage';

interface Ctx {
  id: PerspectiveId | null;
  perspective: Perspective | null;
  set: (id: PerspectiveId | null) => void;
  /** האם להציג נתוני כוח אדם ברמה הראשונה */
  showStaff: boolean;
}

const PerspectiveCtx = createContext<Ctx>({ id: null, perspective: null, set: () => {}, showStaff: true });

const VALID: PerspectiveId[] = ['gov', 'employee', 'citizen', 'research'];

export function PerspectiveProvider({ children }: { children: ReactNode }) {
  const { atlas } = useAtlas();
  const [id, setId] = useState<PerspectiveId | null>(() => {
    const v = getItem(KEYS.perspective) as PerspectiveId | null;
    return v && VALID.includes(v) ? v : null;
  });
  const set = useCallback((v: PerspectiveId | null) => {
    setId(v);
    setItem(KEYS.perspective, v);
  }, []);
  const value = useMemo(() => {
    const perspective = atlas.editorial.perspectives.find((p) => p.id === id) ?? null;
    return { id, perspective, set, showStaff: perspective ? perspective.staff : true };
  }, [atlas, id, set]);
  return <PerspectiveCtx.Provider value={value}>{children}</PerspectiveCtx.Provider>;
}

export const usePerspective = () => useContext(PerspectiveCtx);

export const P_ICON: Record<PerspectiveId, string> = { gov: 'landmark', employee: 'users', citizen: 'home', research: 'flask' };
