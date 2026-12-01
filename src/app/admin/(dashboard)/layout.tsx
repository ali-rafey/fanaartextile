import { redirect } from "next/navigation";
import AdminMobileNav from "@/components/admin/admin-mobile-nav";
import AdminSidebar from "@/components/admin/admin-sidebar";
import { getAdminUser } from "@/lib/admin-guard";
import { countNewFeedback } from "@/lib/db/feedback";

/**
 * Authenticated admin chrome. Middleware already redirects non-admins to the
 * login page; this is the server-side backstop. The user lookup is deduped
 * (see getAdminUser) so navigating between admin tabs costs one auth call,
 * not one per layout + page.
 *
 * Desktop gets the sidebar; phones (and the installed home-screen app) get a
 * top bar and a bottom tab bar, with room left below the content for the bar
 * and the home indicator.
 */
export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [admin, unread] = await Promise.all([
    getAdminUser(),
    countNewFeedback().catch(() => 0),
  ]);
  if (!admin) redirect("/admin/login?error=forbidden");

  return (
    <div className="admin-app min-h-svh bg-white lg:flex">
      <AdminSidebar adminEmail={admin.email} unread={unread} />
      <AdminMobileNav adminEmail={admin.email} unread={unread} />
      <main className="min-w-0 flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-12 lg:py-8">
        {children}
      </main>
    </div>
  );
}
