import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import type { ModalTriggerRule } from '../../types/cms';
import {
  canFireModalTrigger,
  markModalTriggerFired,
  matchesModalDevice,
  matchesModalPageScope,
  normalizeTriggerRule,
} from '../../utils/modalTriggers';
import { isAdminPreviewPath } from '../../utils/queryVariables';

interface ResolvedTriggerItem {
  storageKey: string;
  modalId: string;
  rule: ModalTriggerRule;
  isPageSpecific: boolean;
}

/**
 * Invisible storefront runtime engine that evaluates global & page-specific automatic modal triggers:
 * - Timed delay (`time_delay`)
 * - Scroll depth percentage (`scroll_depth`)
 * - Scroll into target section (`scroll_section`)
 * - Desktop exit intent (`exit_intent`)
 * - Visitor inactivity / idle (`inactivity`)
 * - Immediate page load (`page_load`)
 *
 * Respects per-page overrides (`overrides.disableGlobalModalTriggers`, `overrides.modalTriggers`),
 * frequency caps (session / N-days / page-visit / always), device targeting, and never interrupts
 * an already-open modal, inquiry form, or navigation drawer.
 */
export const ModalTriggerEngine: React.FC = () => {
  const location = useLocation();
  const {
    globalElements,
    activePageRecord,
    activeModalId,
    inquiryOpen,
    navModalOpen,
    openModal,
  } = useShowroom();

  // Keep fresh ref of modal-open state so timers/scroll listeners never stack over open overlays
  const overlayBusyRef = useRef(false);
  overlayBusyRef.current = Boolean(activeModalId) || inquiryOpen || navModalOpen;

  const openModalRef = useRef(openModal);
  openModalRef.current = openModal;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (isAdminPreviewPath(location.pathname)) return;

    const cleanups: Array<() => void> = [];
    const firedThisPageVisit = new Set<string>();
    const mountTimestamp = Date.now();

    // 1. Collect page-specific trigger rules
    const pageRules: ResolvedTriggerItem[] = [];
    const pageTargetedModalIds = new Set<string>();

    const rawPageTriggers = activePageRecord?.overrides?.modalTriggers;
    if (Array.isArray(rawPageTriggers)) {
      rawPageTriggers.forEach((raw, idx) => {
        const rule = normalizeTriggerRule(raw);
        const modalId = (rule.modalId ?? '').trim();
        if (!rule.enabled || rule.triggerType === 'manual' || !modalId) return;
        pageTargetedModalIds.add(modalId);
        pageRules.push({
          storageKey: `page:${activePageRecord?.id ?? location.pathname}:${modalId}:${rule.id ?? idx}`,
          modalId,
          rule,
          isPageSpecific: true,
        });
      });
    }

    // 2. Collect global modal rules (unless disabled on this page or overridden for the same modal)
    const globalRules: ResolvedTriggerItem[] = [];
    if (!activePageRecord?.overrides?.disableGlobalModalTriggers) {
      globalElements
        .filter((g) => g.slot === 'modal')
        .forEach((modal) => {
          if (pageTargetedModalIds.has(modal.id)) return;
          const rule = normalizeTriggerRule(modal.settings?.trigger);
          if (!rule.enabled || rule.triggerType === 'manual') return;
          if (
            !matchesModalPageScope(
              rule.pageScope,
              rule.targetPages,
              location.pathname,
              activePageRecord?.slug
            )
          ) {
            return;
          }
          globalRules.push({
            storageKey: `global:${modal.id}:${rule.triggerType}`,
            modalId: modal.id,
            rule,
            isPageSpecific: false,
          });
        });
    }

    const activeRules = [...pageRules, ...globalRules].filter((item) =>
      matchesModalDevice(item.rule.device)
    );

    if (activeRules.length === 0) return;

    const tryFire = (item: ResolvedTriggerItem): boolean => {
      if (overlayBusyRef.current) return false;
      if (!canFireModalTrigger(item.storageKey, item.rule, firedThisPageVisit)) return false;
      markModalTriggerFired(item.storageKey, item.rule, firedThisPageVisit);
      openModalRef.current(item.modalId);
      return true;
    };

    const hasElapsedMinTime = (rule: ModalTriggerRule): boolean => {
      const minSec = Math.max(0, Number(rule.minTimeOnPageSeconds ?? 0));
      return Date.now() - mountTimestamp >= minSec * 1000;
    };

    activeRules.forEach((item) => {
      const { rule } = item;

      // 1) Page Load / Timed Delay
      if (rule.triggerType === 'page_load' || rule.triggerType === 'time_delay') {
        const delayMs =
          rule.triggerType === 'page_load'
            ? Math.max(0, Number(rule.delaySeconds ?? 0.4) * 1000)
            : Math.max(0.5, Number(rule.delaySeconds ?? 5)) * 1000;

        const timerId = window.setTimeout(() => {
          tryFire(item);
        }, delayMs);
        cleanups.push(() => window.clearTimeout(timerId));
        return;
      }

      // 2) Scroll Depth (%)
      if (rule.triggerType === 'scroll_depth') {
        const targetPct = Math.min(100, Math.max(5, Number(rule.scrollPercent ?? 45)));
        let done = false;
        const onScroll = () => {
          if (done || !hasElapsedMinTime(rule)) return;
          const docEl = document.documentElement;
          const scrollable = Math.max(1, docEl.scrollHeight - window.innerHeight);
          const pct = (window.scrollY / scrollable) * 100;
          if (pct >= targetPct) {
            if (tryFire(item)) {
              done = true;
              window.removeEventListener('scroll', onScroll);
            }
          }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        cleanups.push(() => window.removeEventListener('scroll', onScroll));
        return;
      }

      // 3) Scroll into Section (#anchorId)
      if (rule.triggerType === 'scroll_section') {
        const cleanId = (rule.sectionId ?? '').trim().replace(/^#/, '');
        if (!cleanId || typeof IntersectionObserver === 'undefined') return;
        let observer: IntersectionObserver | null = null;
        let retryTimer: number | null = null;
        let attempts = 0;

        const attach = () => {
          const el = document.getElementById(cleanId);
          if (!el) {
            attempts += 1;
            if (attempts <= 10) {
              retryTimer = window.setTimeout(attach, 350);
            }
            return;
          }
          observer = new IntersectionObserver(
            (entries) => {
              if (!hasElapsedMinTime(rule)) return;
              if (entries.some((e) => e.isIntersecting)) {
                if (tryFire(item)) {
                  observer?.disconnect();
                }
              }
            },
            { threshold: 0.25 }
          );
          observer.observe(el);
        };
        attach();

        cleanups.push(() => {
          if (retryTimer !== null) window.clearTimeout(retryTimer);
          observer?.disconnect();
        });
        return;
      }

      // 4) Exit Intent (Desktop cursor exiting top edge)
      if (rule.triggerType === 'exit_intent') {
        let done = false;
        const minWaitMs = Math.max(0, Number(rule.minTimeOnPageSeconds ?? 2)) * 1000;
        const onMouseOut = (e: MouseEvent) => {
          if (done) return;
          if (Date.now() - mountTimestamp < minWaitMs) return;
          const related = e.relatedTarget as Node | null;
          if (!related && e.clientY <= 12) {
            if (tryFire(item)) {
              done = true;
              document.removeEventListener('mouseout', onMouseOut);
            }
          }
        };
        document.addEventListener('mouseout', onMouseOut);
        cleanups.push(() => document.removeEventListener('mouseout', onMouseOut));
        return;
      }

      // 5) Visitor Inactivity / Idle
      if (rule.triggerType === 'inactivity') {
        const idleMs = Math.max(2, Number(rule.delaySeconds ?? 20)) * 1000;
        let timerId: number | null = null;
        let done = false;

        const resetIdle = () => {
          if (done) return;
          if (timerId !== null) window.clearTimeout(timerId);
          timerId = window.setTimeout(() => {
            if (tryFire(item)) {
              done = true;
              detachEvents();
            }
          }, idleMs);
        };

        const events: Array<keyof WindowEventMap> = [
          'mousemove',
          'mousedown',
          'keydown',
          'scroll',
          'touchstart',
        ];
        const detachEvents = () => {
          events.forEach((ev) => window.removeEventListener(ev, resetIdle));
        };
        events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
        resetIdle();

        cleanups.push(() => {
          if (timerId !== null) window.clearTimeout(timerId);
          detachEvents();
        });
      }
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [location.pathname, activePageRecord, globalElements]);

  return null;
};
