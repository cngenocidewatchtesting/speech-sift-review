import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pinLogin } from "@/lib/pin-login.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Sign in — Speech Review Library" },
      { name: "description", content: "Sign in to the Speech Review Library." },
      { property: "og:title", content: "Sign in — Speech Review Library" },
      { property: "og:description", content: "Sign in to the Speech Review Library." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");

  async function pinSubmit() {
    setBusy(true);
    const r = await pinLogin({ data: { pin } });
    if (!r.ok) {
      setBusy(false);
      return void toast.error(r.error);
    }
    const { error } = await supabase.auth.setSession({
      access_token: r.access_token,
      refresh_token: r.refresh_token,
    });
    setBusy(false);
    if (error) return void toast.error(error.message);
    nav({ to: "/queue" });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return void toast.error(error.message);
      nav({ to: "/queue" });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setBusy(false);
      if (error) return void toast.error(error.message);
      toast.success("Check your email to confirm your account.");
      setMode("in");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-lg border bg-card p-8">
        <div>
          <h1 className="text-2xl">Speech Review Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "in" ? "Sign in to continue." : "Create a reviewer account."}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw">Password</Label>
          <Input id="pw" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "in" ? "Sign in" : "Sign up"}
        </Button>
        <button
          type="button"
          className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
        >
          {mode === "in" ? "Need an account? Sign up" : "Have an account? Sign in"}
        </button>
        <div className="space-y-2 border-t pt-5">
          <Label htmlFor="pin">Or sign in with access code</Label>
          <div className="flex gap-2">
            <Input id="pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} />
            <Button type="button" variant="secondary" disabled={busy || !pin} onClick={pinSubmit}>
              Enter
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
