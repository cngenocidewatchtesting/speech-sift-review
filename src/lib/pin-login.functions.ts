import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Shared passcode that signs into the shared reviewer account.
const LOGIN_PIN = "5589";
const SHARED_EMAIL = "shared-reviewer@speech-review.local";

export const pinLogin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ pin: z.string().max(32) }).parse(d))
  .handler(async ({ data }) => {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 800));
    if (data.pin !== LOGIN_PIN) return { ok: false as const, error: "Wrong code" };

    const password = process.env["SHARED_REVIEWER_PASSWORD"];
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!password || !url || !key) return { ok: false as const, error: "Server not configured" };

    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    let res = await anon.auth.signInWithPassword({ email: SHARED_EMAIL, password });
    if (res.error) {
      // First use: create the shared account (signup trigger assigns reviewer role).
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const created = await supabaseAdmin.auth.admin.createUser({
        email: SHARED_EMAIL,
        password,
        email_confirm: true,
      });
      if (created.error && !/already/i.test(created.error.message)) {
        console.error("pin-login create failed", created.error);
        return { ok: false as const, error: "Could not sign in" };
      }
      res = await anon.auth.signInWithPassword({ email: SHARED_EMAIL, password });
    }
    if (res.error || !res.data.session) {
      console.error("pin-login sign-in failed", res.error);
      return { ok: false as const, error: "Could not sign in" };
    }
    return {
      ok: true as const,
      access_token: res.data.session.access_token,
      refresh_token: res.data.session.refresh_token,
    };
  });
