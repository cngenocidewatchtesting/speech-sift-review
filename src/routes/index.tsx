import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Counter-Speech Desk" },
      { name: "description", content: "Human-reviewed counter-speech and post analysis." },
      { property: "og:title", content: "Counter-Speech Desk" },
      { property: "og:description", content: "Human-reviewed counter-speech and post analysis." },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/analyze" : "/auth" });
  },
});
