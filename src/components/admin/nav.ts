import type { IconName } from "@/components/admin/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * The admin's sections, shared by the desktop sidebar and the phone tab bar
 * so the two can never drift apart. `tab` marks the four that get a place in
 * the phone's bottom bar; the rest live behind its "More" sheet.
 */
export interface AdminNavLink {
  href: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short?: string;
  icon: IconName;
  exact: boolean;
  tab: boolean;
  /** Shows the unread-message count. */
  inbox?: boolean;
}

export const ADMIN_NAV: AdminNavLink[] = [
  { href: "/admin", label: "Dashboard", short: "Home", icon: "grid", exact: true, tab: true },
  { href: "/admin/analytics", label: "Analytics", icon: "chart", exact: false, tab: true },
  { href: "/admin/hero", label: "Hero Video", icon: "play", exact: false, tab: false },
  { href: "/admin/fabrics", label: "Fabrics", icon: "layers", exact: false, tab: true },
  { href: "/admin/threads", label: "Threads", icon: "spool", exact: false, tab: false },
  { href: "/admin/blogs", label: "Journal", icon: "book", exact: false, tab: false },
  {
    href: "/admin/feedback",
    label: "Feedback",
    short: "Inbox",
    icon: "chat",
    exact: false,
    tab: true,
    inbox: true,
  },
];

export const isActive = (link: AdminNavLink, pathname: string) =>
  link.exact ? pathname === link.href : pathname.startsWith(link.href);

export async function signOut() {
  await getSupabaseBrowserClient().auth.signOut();
  window.location.assign("/admin/login");
}

/** "9+" past nine, so a badge never grows wider than its pill. */
export const badgeCount = (n: number) => (n > 9 ? "9+" : String(n));
