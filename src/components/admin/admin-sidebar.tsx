"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/admin/icons";
import { ADMIN_NAV, badgeCount, isActive, signOut } from "@/components/admin/nav";

/**
 * Pinterest-style rail: white, borderless, with pill nav items that fill grey
 * on hover and go solid black when active. Desktop only — phones get the
 * top bar and bottom tabs in admin-mobile-nav.tsx.
 */
export default function AdminSidebar({
  adminEmail,
  unread = 0,
}: {
  adminEmail: string;
  unread?: number;
}) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col bg-white px-3 py-5 lg:flex">
      <Link
        href="/admin"
        className="flex items-center gap-3 rounded-2xl px-3 py-2 transition-colors hover:bg-neutral-100"
      >
        <Image
          src="/images/brand/logo-ink.png"
          alt="Fanaar"
          width={1131}
          height={823}
          className="h-7 w-auto"
        />
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-neutral-400">
          Admin
        </span>
      </Link>

      <nav className="mt-6 flex flex-1 flex-col gap-1.5">
        {ADMIN_NAV.map((link) => {
          const active = isActive(link, pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              prefetch
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3.5 rounded-full px-4 py-3 text-sm font-semibold transition-colors duration-200 ${
                active
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              <Icon name={link.icon} />
              <span className="flex-1">{link.label}</span>
              {link.inbox && unread > 0 ? (
                <span
                  className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold ${
                    active ? "bg-white text-neutral-900" : "bg-neutral-900 text-white"
                  }`}
                >
                  {badgeCount(unread)}
                  <span className="sr-only"> unread</span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="rounded-2xl bg-neutral-50 p-3">
        <p className="truncate px-1 text-xs font-medium text-neutral-500" title={adminEmail}>
          {adminEmail}
        </p>
        <div className="mt-2 flex items-center gap-1">
          {/* A new tab: from the installed phone app there is no back button
              to find the way home again. */}
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="flex-1 rounded-full px-3 py-2 text-center text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-200/70"
          >
            View site
          </a>
          <button
            type="button"
            onClick={signOut}
            className="flex-1 rounded-full px-3 py-2 text-xs font-semibold text-neutral-600 transition-colors hover:bg-neutral-200/70"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
