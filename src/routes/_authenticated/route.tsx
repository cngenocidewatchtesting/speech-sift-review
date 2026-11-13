import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV = [
  { to: "/analyze", label: "Analyze" },
  { to: "/queue", label: "Review queue" },
  { to: "/library", label: "Library" },
  { to: "/trends", label: "Trends" },
  { to: "/watchlist", label: "Watchlist" },
  { to: "/import-words", label: "Import words" },
  { to: "/references", label: "HateXplain" },
  { to: "/settings", label: "Settings" },
  { to: "/about", label: "About" },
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
      <header className="border-b-2 border-primary bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-6 py-4">
          <span className="font-display text-lg font-semibold tracking-tight text-primary">Counter-Speech Desk</span>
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
            <span className="max-w-48 truncate">
              {me?.email} {me?.isAdmin ? "· admin" : ""}
            </span>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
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
