import type {
  ModalPageScope,
  ModalTriggerDevice,
  ModalTriggerFrequency,
  ModalTriggerRule,
  ModalTriggerType,
} from '../types/cms';
import { normalizeSlug } from './catalogQuery';
import { isDynamicSlugPattern, matchDynamicPageSlug } from './dynamicRouteMatch';

export const MODAL_TRIGGER_TYPE_OPTIONS: Array<{
  value: ModalTriggerType;
  label: string;
  hint: string;
}> = [
  {
    value: 'time_delay',
    label: 'Timed Delay',
    hint: 'Open automatically after the visitor spends a set number of seconds on the page.',
  },
  {
    value: 'scroll_depth',
    label: 'Scroll Depth (%)',
    hint: 'Open once the visitor scrolls down a chosen percentage of the page.',
  },
  {
    value: 'scroll_section',
    label: 'Reach a Section',
    hint: 'Open when a specific page section (e.g. #featured or #contact) scrolls into view.',
  },
  {
    value: 'exit_intent',
    label: 'Exit Intent (Desktop)',
    hint: 'Open when a desktop visitor moves their cursor toward the top edge to leave.',
  },
  {
    value: 'inactivity',
    label: 'Visitor Inactivity / Idle',
    hint: 'Open after the visitor stays idle with no mouse, scroll, or keyboard activity.',
  },
  {
    value: 'page_load',
    label: 'Immediately on Page Load',
    hint: 'Open right after the page finishes loading (respects frequency cap).',
  },
];

export const MODAL_FREQUENCY_OPTIONS: Array<{
  value: ModalTriggerFrequency;
  label: string;
}> = [
  { value: 'once_session', label: 'Once per browser session' },
  { value: 'once_days', label: 'Once every N days (remember visitor)' },
  { value: 'once_per_page', label: 'Once per page visit' },
  { value: 'always', label: 'Every visit (no cooldown)' },
];

export const MODAL_DEVICE_OPTIONS: Array<{
  value: ModalTriggerDevice;
  label: string;
}> = [
  { value: 'all', label: 'All devices' },
  { value: 'desktop', label: 'Desktop only' },
  { value: 'mobile', label: 'Mobile only' },
];

export function createDefaultModalTriggerRule(
  overrides?: Partial<ModalTriggerRule>
): ModalTriggerRule {
  return {
    id: `trig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    enabled: false,
    triggerType: 'time_delay',
    delaySeconds: 5,
    scrollPercent: 45,
    sectionId: 'featured',
    frequency: 'once_session',
    cooldownDays: 7,
    device: 'all',
    pageScope: 'all',
    targetPages: [],
    minTimeOnPageSeconds: 2,
    ...overrides,
  };
}

export function normalizeTriggerRule(raw: unknown): ModalTriggerRule {
  if (!raw || typeof raw !== 'object') {
    return createDefaultModalTriggerRule({ enabled: false });
  }
  const obj = raw as Partial<ModalTriggerRule>;
  return {
    ...createDefaultModalTriggerRule({ enabled: Boolean(obj.enabled) }),
    ...obj,
    enabled: Boolean(obj.enabled),
    triggerType: obj.triggerType ?? 'time_delay',
    frequency: obj.frequency ?? 'once_session',
    device: obj.device ?? 'all',
    pageScope: obj.pageScope ?? 'all',
    targetPages: Array.isArray(obj.targetPages)
      ? obj.targetPages.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
      : [],
  };
}

export function shortTriggerBadge(rule?: ModalTriggerRule | null): string | null {
  if (!rule || !rule.enabled || rule.triggerType === 'manual') return null;
  switch (rule.triggerType) {
    case 'time_delay':
      return `Auto · ${Math.max(1, Number(rule.delaySeconds ?? 5))}s delay`;
    case 'scroll_depth':
      return `Auto · ${Math.min(100, Math.max(5, Number(rule.scrollPercent ?? 45)))}% scroll`;
    case 'scroll_section':
      return `Auto · #${(rule.sectionId || 'section').replace(/^#/, '')}`;
    case 'exit_intent':
      return 'Auto · Exit intent';
    case 'inactivity':
      return `Auto · ${Math.max(2, Number(rule.delaySeconds ?? 20))}s idle`;
    case 'page_load':
      return 'Auto · On load';
    default:
      return null;
  }
}

export function describeModalTrigger(rule?: ModalTriggerRule | null, isPageSpecific = false): string {
  if (!rule || !rule.enabled || rule.triggerType === 'manual') {
    return 'Manual only — opens when a visitor clicks a button or link.';
  }
  let when = '';
  switch (rule.triggerType) {
    case 'time_delay':
      when = `after ${Math.max(1, Number(rule.delaySeconds ?? 5))}s on page`;
      break;
    case 'scroll_depth':
      when = `after scrolling ${Math.min(100, Math.max(5, Number(rule.scrollPercent ?? 45)))}% down`;
      break;
    case 'scroll_section':
      when = `when #${(rule.sectionId || 'featured').replace(/^#/, '')} enters view`;
      break;
    case 'exit_intent':
      when = 'when cursor moves to leave (exit intent)';
      break;
    case 'inactivity':
      when = `after ${Math.max(2, Number(rule.delaySeconds ?? 20))}s of inactivity`;
      break;
    case 'page_load':
      when = 'immediately on page load';
      break;
  }

  let freq = 'once per session';
  if (rule.frequency === 'once_days') {
    const d = Math.max(1, Number(rule.cooldownDays ?? 7));
    freq = `once every ${d} ${d === 1 ? 'day' : 'days'}`;
  } else if (rule.frequency === 'once_per_page') {
    freq = 'once per page visit';
  } else if (rule.frequency === 'always') {
    freq = 'every visit';
  }

  const dev =
    rule.device === 'desktop'
      ? ' on desktop'
      : rule.device === 'mobile'
        ? ' on mobile'
        : '';

  let where = '';
  if (!isPageSpecific) {
    const targets = rule.targetPages ?? [];
    if (rule.pageScope === 'include') {
      where =
        targets.length > 0
          ? ` on ${targets.join(', ')}`
          : ' (no target pages selected yet)';
    } else if (rule.pageScope === 'exclude' && targets.length > 0) {
      where = ` on all pages except ${targets.join(', ')}`;
    } else {
      where = ' on all pages';
    }
  }

  return `Opens automatically ${when}${where}${dev} — ${freq}.`;
}

function matchesSinglePattern(
  patternRaw: string,
  pathname: string,
  activePageSlug?: string | null
): boolean {
  const pattern = normalizeSlug(patternRaw);
  const cleanPath = normalizeSlug(pathname);
  if (pattern === cleanPath) return true;
  if (activePageSlug && normalizeSlug(activePageSlug) === pattern) return true;
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -1); // keep trailing slash
    return cleanPath.startsWith(prefix) || cleanPath === prefix.slice(0, -1);
  }
  if (isDynamicSlugPattern(pattern)) {
    return matchDynamicPageSlug(pattern, cleanPath) !== null;
  }
  return false;
}

export function matchesModalPageScope(
  scope: ModalPageScope | undefined,
  targetPages: string[] | undefined,
  pathname: string,
  activePageSlug?: string | null
): boolean {
  const effectiveScope: ModalPageScope = scope ?? 'all';
  if (effectiveScope === 'all') return true;
  const patterns = (targetPages ?? []).map((p) => p.trim()).filter(Boolean);
  if (effectiveScope === 'include') {
    if (patterns.length === 0) return false;
    return patterns.some((p) => matchesSinglePattern(p, pathname, activePageSlug));
  }
  if (effectiveScope === 'exclude') {
    if (patterns.length === 0) return true;
    return !patterns.some((p) => matchesSinglePattern(p, pathname, activePageSlug));
  }
  return true;
}

export function matchesModalDevice(device: ModalTriggerDevice | undefined): boolean {
  if (!device || device === 'all') return true;
  if (typeof window === 'undefined') return true;
  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  return device === 'mobile' ? isMobile : !isMobile;
}

const SESSION_PREFIX = 'pt_modal_trig_sess_v1:';
const PERSIST_PREFIX = 'pt_modal_trig_days_v1:';

export function canFireModalTrigger(
  storageKey: string,
  rule: ModalTriggerRule,
  firedThisPageVisit: Set<string>
): boolean {
  if (firedThisPageVisit.has(storageKey)) return false;
  const freq: ModalTriggerFrequency = rule.frequency ?? 'once_session';
  if (freq === 'always' || freq === 'once_per_page') return true;
  if (typeof window === 'undefined') return true;
  try {
    if (freq === 'once_session') {
      return window.sessionStorage.getItem(`${SESSION_PREFIX}${storageKey}`) !== '1';
    }
    if (freq === 'once_days') {
      const raw = window.localStorage.getItem(`${PERSIST_PREFIX}${storageKey}`);
      if (!raw) return true;
      const lastTs = Number(raw);
      if (!Number.isFinite(lastTs)) return true;
      const days = Math.max(1, Number(rule.cooldownDays ?? 7));
      return Date.now() - lastTs >= days * 86_400_000;
    }
  } catch {
    return true;
  }
  return true;
}

export function markModalTriggerFired(
  storageKey: string,
  rule: ModalTriggerRule,
  firedThisPageVisit: Set<string>
): void {
  firedThisPageVisit.add(storageKey);
  const freq: ModalTriggerFrequency = rule.frequency ?? 'once_session';
  if (typeof window === 'undefined') return;
  try {
    if (freq === 'once_session') {
      window.sessionStorage.setItem(`${SESSION_PREFIX}${storageKey}`, '1');
    } else if (freq === 'once_days') {
      window.localStorage.setItem(`${PERSIST_PREFIX}${storageKey}`, String(Date.now()));
    }
  } catch {
    /* Ignore storage quota errors in private browsing */
  }
}
