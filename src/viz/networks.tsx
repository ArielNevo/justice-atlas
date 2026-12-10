// בניית רשתות מתוך הנתונים: יחידות↔נושאים, נושא↔נושא, ומרחב הצדק המלא
import type { Index } from '../lib/data';
import { fmt } from '../lib/format';
import type { NetLink, NetNode } from './Network';

export const NODE_KIND_LABEL: Record<string, string> = {
  unit: 'יחידה',
  topic: 'נושא',
  journey: 'מסע חיים',
  population: 'אוכלוסייה',
  value: 'ערך ציבורי',
};

export function unitRadius(staff: number | null, scale = 1) {
  return (staff ? 4 + Math.sqrt(staff) * 0.42 : 5) * scale;
}

/** רשת דו-צדדית: יחידות (עיגולים) ונושאים (טבעות) */
export function unitTopicNetwork(idx: Index, scale = 1) {
  const nodes: NetNode[] = [];
  const links: NetLink[] = [];
  for (const u of idx.atlas.units) {
    const g = idx.group.get(u.group)!;
    nodes.push({
      id: 'u:' + u.id,
      label: u.short,
      kind: 'unit',
      r: unitRadius(u.staff.actual, scale),
      color: g.color,
      href: '/unit/' + u.id,
      tip: (
        <>
          <b>{u.name}</b>
          <span className="t-meta">
            {g.name}
            {u.staff.actual ? ` · ${fmt(u.staff.actual, 0)} עובדים` : ''}
          </span>
        </>
      ),
    });
    for (const t of u.topics) links.push({ source: 'u:' + u.id, target: 't:' + t, w: 1 });
  }
  for (const t of idx.atlas.topics) {
    const d = idx.domain.get(t.domain)!;
    const n = idx.unitsByTopic.get(t.id)?.length ?? 0;
    nodes.push({
      id: 't:' + t.id,
      label: t.name,
      kind: 'topic',
      r: (5 + Math.sqrt(n) * 2.2) * scale,
      color: d.color,
      ring: true,
      href: '/topic/' + t.id,
      tip: (
        <>
          <b>{t.name}</b>
          <span className="t-meta">נושא · {n} יחידות</span>
        </>
      ),
    });
  }
  return { nodes, links };
}

/** מרחב הנושאים: נושאים מחוברים לפי יחידות משותפות */
export function topicSpace(idx: Index) {
  const topics = idx.atlas.topics;
  const nodes: NetNode[] = topics.map((t) => {
    const d = idx.domain.get(t.domain)!;
    const n = idx.unitsByTopic.get(t.id)?.length ?? 0;
    const staff = (idx.unitsByTopic.get(t.id) ?? []).reduce((s, u) => s + (u.staff.actual ?? 0), 0);
    return {
      id: t.id,
      label: t.name,
      kind: 'topic',
      r: 7 + Math.sqrt(n) * 4,
      color: d.color,
      cluster: t.domain,
      href: '/topic/' + t.id,
      tip: (
        <>
          <b>{t.name}</b>
          <span className="t-meta">
            {d.name} · {n} יחידות{staff ? ` · ${fmt(staff, 0)} עובדים ביחידות אלה` : ''}
          </span>
        </>
      ),
    };
  });
  const links: NetLink[] = [];
  for (let i = 0; i < topics.length; i++)
    for (let j = i + 1; j < topics.length; j++) {
      const a = new Set((idx.unitsByTopic.get(topics[i].id) ?? []).map((u) => u.id));
      const shared = (idx.unitsByTopic.get(topics[j].id) ?? []).filter((u) => a.has(u.id)).length;
      if (shared > 0) links.push({ source: topics[i].id, target: topics[j].id, w: shared });
    }
  return { nodes, links };
}

export const DOMAIN_POS: Record<string, [number, number]> = {
  justice: [0.72, 0.3],
  economy: [0.28, 0.32],
  rights: [0.7, 0.74],
  family: [0.3, 0.75],
  governance: [0.5, 0.52],
};
