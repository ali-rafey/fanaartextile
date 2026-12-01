"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { COLLECTOR_PATH, NO_TRACK_KEY, parseItemRef } from "@/lib/analytics/shared";

/**
 * First-party, bot-filtered view counting for the admin analytics screen.
 *
 * A view only counts once a person has had the page in front of them for two
 * seconds, or interacted with it — prerenders, background tabs and bounce-
 * through clicks never register. Automation (webdriver, headless browsers) is
 * reported as filtered instead of counted, crawlers are rejected server-side by
 * user agent, and the admin's own browser is excluded entirely. It only runs
 * on the live host, so local development and preview deployments stay out.
 */

const VIEW_AFTER_MS = 2000;
const CARD_SEEN_MS = 1000;
const CARD_REPEAT_MS = 30 * 60 * 1000;
const CARD_SEEN_STORE = "fanaar:cards";

type Item = { kind: string; slug: string };

// Once per page load. The entry source belongs to the first view that actually
// counts — if the landing page is left within two seconds, the next page
// inherits it (document.referrer still names the real origin).
let entryPending = true;
let automationReported = false;

function post(body: object) {
  const data = JSON.stringify(body);
  try {
    if (navigator.sendBeacon?.(COLLECTOR_PATH, data)) return;
  } catch {
    /* fall through to fetch */
  }
  fetch(COLLECTOR_PATH, { method: "POST", body: data, keepalive: true }).catch(() => {});
}

function automationSignal(): string | null {
  if (navigator.webdriver) return "automation";
  if (/HeadlessChrome|PhantomJS/i.test(navigator.userAgent)) return "headless";
  if (!navigator.languages || navigator.languages.length === 0) return "headless";
  return null;
}

/** Where this visit came from — read once, on the first page of the visit. */
function entrySignals(): Record<string, string | number> {
  const params = new URLSearchParams(window.location.search);
  let ref = "";
  try {
    if (document.referrer) {
      const from = new URL(document.referrer);
      // A reload or a new tab opened from our own page is not a new entry.
      if (from.host === window.location.host) return { nav: 1 };
      ref = from.hostname;
    }
  } catch {
    /* unreadable referrer: treat as direct */
  }
  return {
    ref,
    us: (params.get("utm_source") ?? "").slice(0, 60),
    um: (params.get("utm_medium") ?? "").slice(0, 40),
    paid: ["gclid", "gbraid", "wbraid", "msclkid", "ttclid"].some((k) => params.has(k)) ? 1 : 0,
    fb: params.has("fbclid") ? 1 : 0,
  };
}

/** How far through the content the reader has got, as a percentage. */
function readDepth(): number {
  const article = document.querySelector<HTMLElement>("article");
  if (article) {
    const rect = article.getBoundingClientRect();
    if (rect.height <= 0) return 100;
    const seen = Math.min(rect.height, Math.max(0, window.innerHeight - rect.top));
    return Math.round((seen / rect.height) * 100);
  }
  const total = document.documentElement.scrollHeight;
  if (total <= 0) return 100;
  return Math.round(Math.min(1, (window.scrollY + window.innerHeight) / total) * 100);
}

/** At least half the card inside the viewport right now. */
function mostlyVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  const area = rect.width * rect.height;
  if (area <= 0) return false;
  const w = Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
  const h = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  return w > 0 && h > 0 && (w * h) / area >= 0.5;
}

function cardSeenRecently(ref: string): boolean {
  try {
    const seen = JSON.parse(sessionStorage.getItem(CARD_SEEN_STORE) ?? "{}") as Record<string, number>;
    return Date.now() - (seen[ref] ?? 0) < CARD_REPEAT_MS;
  } catch {
    return false;
  }
}

function rememberCards(refs: string[]) {
  try {
    const seen = JSON.parse(sessionStorage.getItem(CARD_SEEN_STORE) ?? "{}") as Record<string, number>;
    const now = Date.now();
    for (const ref of refs) seen[ref] = now;
    sessionStorage.setItem(CARD_SEEN_STORE, JSON.stringify(seen));
  } catch {
    /* storage unavailable: counts may repeat within a session, nothing worse */
  }
}

export default function Tracker({ host }: { host: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (window.location.host !== host) return;

    if (pathname.startsWith("/admin")) {
      // The owner's browser is never counted, here or on the public pages.
      try {
        localStorage.setItem(NO_TRACK_KEY, "1");
      } catch {
        /* private mode: the server still skips signed-in admins */
      }
      return;
    }
    try {
      if (localStorage.getItem(NO_TRACK_KEY) === "1") return;
    } catch {
      /* storage unavailable: carry on */
    }

    const automated = automationSignal();
    if (automated) {
      if (!automationReported) post({ t: "filtered", r: automated });
      automationReported = true;
      return;
    }

    if (document.querySelector("[data-track-skip]")) return;
    const marker = document.querySelector<HTMLElement>("[data-track-view]");
    const item: Item | null = marker
      ? parseItemRef(marker.dataset.trackView)
      : { kind: "page", slug: pathname };
    if (!item) return;
    const ownRef = `${item.kind}:${item.slug}`;

    // ── The view ──────────────────────────────────────────────────────────
    let counted = false;
    let viewId: number | null = null;
    let engagePending = false;
    let engagedMs = 0;
    let visibleSince: number | null =
      document.visibilityState === "visible" ? performance.now() : null;
    let depth = readDepth();
    let gateTimer: number | undefined;

    const engaged = () =>
      engagedMs + (visibleSince !== null ? performance.now() - visibleSince : 0);

    const sendEngagement = () => {
      if (!counted) return;
      if (viewId === null) {
        engagePending = true;
        return;
      }
      post({ t: "engage", id: viewId, ms: Math.round(engaged()), d: depth });
    };

    const countView = () => {
      if (counted) return;
      counted = true;
      window.clearTimeout(gateTimer);
      const source = entryPending ? entrySignals() : { nav: 1 };
      entryPending = false;
      fetch(COLLECTOR_PATH, {
        method: "POST",
        body: JSON.stringify({ t: "view", kind: item.kind, slug: item.slug, ...source }),
        keepalive: true,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { id?: number | null } | null) => {
          viewId = typeof data?.id === "number" ? data.id : null;
          if (engagePending && viewId !== null) {
            engagePending = false;
            sendEngagement();
          }
        })
        .catch(() => {});
      flushCards();
    };

    const armGate = () => {
      window.clearTimeout(gateTimer);
      if (counted || visibleSince === null) return;
      gateTimer = window.setTimeout(countView, Math.max(0, VIEW_AFTER_MS - engaged()));
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        visibleSince = performance.now();
        armGate();
      } else {
        if (visibleSince !== null) engagedMs += performance.now() - visibleSince;
        visibleSince = null;
        window.clearTimeout(gateTimer);
        sendEngagement();
        flushCards();
      }
    };

    let depthFrame = 0;
    const onScroll = () => {
      cancelAnimationFrame(depthFrame);
      depthFrame = requestAnimationFrame(() => {
        depth = Math.max(depth, readDepth());
      });
    };

    // Any deliberate input is proof enough of a person.
    const onInteract = () => {
      if (document.visibilityState === "visible") countView();
    };

    // ── Listing cards: impressions and clicks ─────────────────────────────
    const pendingCards = new Set<string>();
    const countedCards = new Set<string>();
    const cardTimers = new Map<Element, number>();
    const observed = new WeakSet<Element>();
    let flushTimer: number | undefined;

    function flushCards() {
      window.clearTimeout(flushTimer);
      if (!counted || pendingCards.size === 0) return;
      const refs = [...pendingCards];
      pendingCards.clear();
      rememberCards(refs);
      post({ t: "imp", items: refs });
    }

    const queueCard = (ref: string) => {
      if (ref === ownRef || countedCards.has(ref) || cardSeenRecently(ref)) return;
      countedCards.add(ref);
      pendingCards.add(ref);
      window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushCards, 1500);
    };

    const cardObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ref = (entry.target as HTMLElement).dataset.trackCard;
          if (!ref) continue;
          if (entry.isIntersecting) {
            if (!cardTimers.has(entry.target)) {
              cardTimers.set(
                entry.target,
                window.setTimeout(() => {
                  cardTimers.delete(entry.target);
                  // Re-check: a card swept past by a scroll can be
                  // "intersecting" at the start and gone by the end.
                  if (document.visibilityState === "visible" && mostlyVisible(entry.target)) {
                    queueCard(ref);
                  }
                }, CARD_SEEN_MS)
              );
            }
          } else {
            window.clearTimeout(cardTimers.get(entry.target));
            cardTimers.delete(entry.target);
          }
        }
      },
      { threshold: 0.5 }
    );

    const observeCards = () => {
      document.querySelectorAll<HTMLElement>("[data-track-card]").forEach((card) => {
        if (observed.has(card)) return;
        observed.add(card);
        cardObserver.observe(card);
      });
    };

    let scanFrame = 0;
    const mutationObserver = new MutationObserver(() => {
      cancelAnimationFrame(scanFrame);
      scanFrame = requestAnimationFrame(observeCards);
    });

    const onClick = (event: MouseEvent) => {
      const card = (event.target as Element | null)?.closest?.<HTMLElement>("[data-track-card]");
      const ref = card?.dataset.trackCard;
      if (!ref || !parseItemRef(ref)) return;
      countView();
      post({ t: "click", items: [ref] });
    };

    const onPageHide = () => {
      if (visibleSince !== null) {
        engagedMs += performance.now() - visibleSince;
        visibleSince = null;
      }
      sendEngagement();
      flushCards();
    };

    observeCards();
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    for (const type of ["pointerdown", "keydown", "touchstart", "wheel"] as const) {
      window.addEventListener(type, onInteract, { passive: true, once: true });
    }
    armGate();

    return () => {
      // Leaving the page (client-side navigation): settle what we know.
      if (visibleSince !== null) {
        engagedMs += performance.now() - visibleSince;
        visibleSince = null;
      }
      sendEngagement();
      flushCards();

      window.clearTimeout(gateTimer);
      window.clearTimeout(flushTimer);
      cardTimers.forEach((timer) => window.clearTimeout(timer));
      cancelAnimationFrame(depthFrame);
      cancelAnimationFrame(scanFrame);
      cardObserver.disconnect();
      mutationObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      for (const type of ["pointerdown", "keydown", "touchstart", "wheel"] as const) {
        window.removeEventListener(type, onInteract);
      }
    };
  }, [pathname, host]);

  return null;
}
