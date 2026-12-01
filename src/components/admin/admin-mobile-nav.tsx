"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/admin/icons";
import { ADMIN_NAV, badgeCount, isActive, signOut } from "@/components/admin/nav";

/**
 * The admin on a phone — and as the installed "Fanaar Admin" home-screen app.
 *
 * A slim top bar (brand + refresh: an installed web app has no browser
 * reload button) and an iOS-style tab bar for the four sections used most on
 * the go. Everything else sits in the "More" sheet. Both bars pad themselves
 * with the safe-area insets so nothing hides under the notch or the home
 * indicator. Hidden from lg up, where the sidebar takes over.
 */
export default function AdminMobileNav({
  adminEmail,
  unread = 0,
}: {
  adminEmail: string;
  unread?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const firstMoreItem = useRef<HTMLAnchorElement>(null);

  const tabs = ADMIN_NAV.filter((link) => link.tab);
  const extras = ADMIN_NAV.filter((link) => !link.tab);
  const inMore = extras.some((link) => isActive(link, pathname));

  // A navigation closes the sheet.
  const [sheetPath, setSheetPath] = useState(pathname);
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    setMoreOpen(false);
  }

  useEffect(() => {
    if (!moreOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    firstMoreItem.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const button = moreButton.current;
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [moreOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-neutral-200/70 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <Link href="/admin" className="flex items-center gap-2.5" aria-label="Fanaar admin — dashboard">
            <Image
              src="/images/brand/logo-ink.png"
              alt=""
              width={1131}
              height={823}
              className="h-6 w-auto"
              priority
            />
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-400">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            aria-label="Refresh"
            className="flex h-11 w-11 items-center justify-center rounded-full text-neutral-600 transition-colors active:bg-neutral-100"
          >
            <Icon
              name="refresh"
              className={`h-5 w-5 ${refreshing ? "motion-safe:animate-spin" : ""}`}
            />
          </button>
        </div>
      </header>

      <nav
        aria-label="Admin sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200/70 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map((link) => {
            const active = isActive(link, pathname) && !moreOpen;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 pt-2 pb-1.5 text-[10px] font-semibold transition-colors ${
                    active ? "text-neutral-900" : "text-neutral-400 active:text-neutral-700"
                  }`}
                >
                  <span className="relative">
                    <Icon name={link.icon} className="h-6 w-6" />
                    {link.inbox && unread > 0 ? (
                      <span className="absolute -top-1 -right-2.5 min-w-4 rounded-full bg-neutral-900 px-1 text-center text-[10px] leading-4 font-bold text-white ring-2 ring-white">
                        {badgeCount(unread)}
                        <span className="sr-only"> unread</span>
                      </span>
                    ) : null}
                  </span>
                  {link.short ?? link.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={moreButton}
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              className={`flex w-full flex-col items-center gap-1 pt-2 pb-1.5 text-[10px] font-semibold transition-colors ${
                moreOpen || inMore ? "text-neutral-900" : "text-neutral-400 active:text-neutral-700"
              }`}
            >
              <Icon name="more" className="h-6 w-6" />
              More
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="More">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-neutral-900/30 motion-safe:animate-[admin-fade-in_200ms_ease-out]"
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white px-3 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl motion-safe:animate-[admin-sheet-in_260ms_cubic-bezier(0.22,1,0.36,1)]">
            <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-neutral-200" />
            <ul className="mt-3 space-y-0.5">
              {extras.map((link, i) => {
                const active = isActive(link, pathname);
                return (
                  <li key={link.href}>
                    <Link
                      ref={i === 0 ? firstMoreItem : undefined}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3.5 rounded-2xl px-4 py-3.5 text-[15px] font-semibold transition-colors ${
                        active ? "bg-neutral-900 text-white" : "text-neutral-800 active:bg-neutral-100"
                      }`}
                    >
                      <Icon name={link.icon} />
                      {link.label}
                    </Link>
                  </li>
                );
              })}
              <li className="mt-2 border-t border-neutral-100 pt-2">
                {/* Opens in the browser — the installed app has no back button. */}
                <a
                  href="/"
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-3.5 rounded-2xl px-4 py-3.5 text-[15px] font-semibold text-neutral-800 transition-colors active:bg-neutral-100"
                >
                  <Icon name="external" />
                  View site
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-neutral-800 transition-colors active:bg-neutral-100"
                >
                  <Icon name="logout" />
                  Sign out
                </button>
              </li>
            </ul>
            <p className="mt-2 truncate px-4 text-xs text-neutral-400">{adminEmail}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
