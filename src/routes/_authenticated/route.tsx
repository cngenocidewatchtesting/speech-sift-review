import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV = [
  { to: "/queue", label: "Review queue" },
  { to: "/library", label: "Library" },
  { to: "/export", label: "Export" },
  { to: "/stats", label: "Stats" },
  { to: "/corrections", label: "Corrections" },
  { to: "/watchlist", label: "Watchlist" },
  { to: "/settings", label: "Settings" },
] as const;

function Layout() {
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-6 py-4">
          <span className="font-display text-lg">Speech Review Library</span>
          <nav className="flex flex-wrap gap-1">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
                activeProps={{ className: "bg-secondary text-secondary-foreground" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
            <span>
              {me?.email} {me?.isAdmin ? "· admin" : ""}
            </span>
            <button onClick={signOut} className="hover:text-foreground">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        {me && !me.isStaff ? (
          <p className="text-muted-foreground">Your account has no role yet. Ask an admin for access.</p>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
