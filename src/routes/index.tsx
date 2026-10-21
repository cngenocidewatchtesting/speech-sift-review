import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Speech Review Library" },
      { name: "description", content: "Internal review tool for flagged posts." },
      { property: "og:title", content: "Speech Review Library" },
      { property: "og:description", content: "Internal review tool for flagged posts." },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/queue" : "/auth" });
  },
});
