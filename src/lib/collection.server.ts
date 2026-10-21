import { z } from "zod";
import { DEFAULT_SETTINGS, matchedPhrases } from "./monitoring";
import type { TablesInsert } from "@/integrations/supabase/types";

const bluePost = z.object({ uri: z.string().max(1000), author: z.object({ did: z.string().max(300) }), record: z.object({ text: z.string().max(30000), createdAt: z.string().datetime({ offset: true }), langs: z.array(z.string()).optional(), reply: z.object({ parent: z.object({ uri: z.string() }) }).optional() }) });
const blueResponse = z.object({ posts: z.array(bluePost).max(100) });
const redditResponse = z.object({ data: z.object({ children: z.array(z.object({ data: z.object({ name: z.string().max(100), title: z.string().max(1000), selftext: z.string().max(50000).default(""), author: z.string().max(300), permalink: z.string().max(2000).startsWith("/"), created_utc: z.number() }) })).max(100) }) });
export async function hashAuthor(author: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(author.trim().toLowerCase()));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function checkedFetch(url: string | URL, init?: RequestInit) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`Official API returned ${response.status}${response.status === 429 ? "; rate limited until a later run" : ""}`);
  return response.json();
}
async function redditToken() {
  const { getApiKey } = await import("./api-keys.server");
  const [client, secret, agent] = await Promise.all([getApiKey("REDDIT_CLIENT_ID"), getApiKey("REDDIT_CLIENT_SECRET"), getApiKey("REDDIT_USER_AGENT")]);
  if (!client || !secret || !agent) throw new Error("Reddit collection needs approved API access, client ID, client secret, and an identifying user agent.");
  const result = z.object({ access_token: z.string() }).parse(await checkedFetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST", headers: { Authorization: `Basic ${btoa(`${client}:${secret}`)}`, "User-Agent": agent, "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials",
  }));
  return { token: result.access_token, agent };
}
export async function collectSource(platform: "bluesky" | "reddit") {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const owner = crypto.randomUUID();
  const job = `collector-${platform}`;
  const lease = await db.rpc("acquire_collection_lease", { job_name: job, owner_id: owner });
  if (lease.error) throw lease.error;
  if (!lease.data) return { skipped: true, inserted: 0 };
  let inserted = 0;
  try {
    const settingsResult = await db.from("collection_settings").select("*").eq("id", "main").maybeSingle();
    if (settingsResult.error) throw settingsResult.error;
    const settings = settingsResult.data ?? DEFAULT_SETTINGS;
    if (!settings[`${platform}_enabled`]) return { skipped: true, inserted: 0 };
    const phrasesResult = await db.from("watchlist").select("*").eq("enabled", true).order("created_at");
    if (phrasesResult.error) throw phrasesResult.error;
    const phrases = phrasesResult.data;
    if (!phrases.length) return { skipped: true, inserted: 0 };
    const jobResult = await db.from("collection_jobs").select("cursor").eq("name", job).single();
    if (jobResult.error) throw jobResult.error;
    const cursor = jobResult.data.cursor % phrases.length;
    // Rotate through five phrases per hourly run instead of unbounded fan-out.
    const selected = Array.from({ length: Math.min(5, phrases.length) }, (_, i) => phrases[(cursor + i) % phrases.length]).filter(p => p !== undefined);
    const reddit = platform === "reddit" ? await redditToken() : null;
    const collected = new Map<string, TablesInsert<"posts">>();
    for (const phrase of selected) {
      const renewed = await db.rpc("renew_collection_lease", { job_name: job, owner_id: owner });
      if (renewed.error) throw renewed.error;
      if (!renewed.data) throw new Error("Collection lease expired");
      const rows: TablesInsert<"posts">[] = [];
      if (platform === "bluesky") {
        const url = new URL("https://api.bsky.app/xrpc/app.bsky.feed.searchPosts");
        url.search = new URLSearchParams({ q: `"${phrase.phrase.replace(/"/g, "")}"`, lang: phrase.language, sort: "latest", limit: "10" }).toString();
        const result = blueResponse.parse(await checkedFetch(url));
        for (const post of result.posts) {
          const parts = post.uri.split("/");
          const rkey = parts.at(-1);
          if (!rkey || !post.uri.startsWith("at://")) continue;
          const language = post.record.langs?.[0] ?? phrase.language;
          const matched = matchedPhrases(post.record.text, phrases, language);
          if (!matched.length) continue;
          let parent: string | null = null;
          if (post.record.reply?.parent.uri) {
            const parentUrl = new URL("https://api.bsky.app/xrpc/app.bsky.feed.getPosts");
            parentUrl.searchParams.append("uris", post.record.reply.parent.uri);
            const parentResult = blueResponse.parse(await checkedFetch(parentUrl));
            parent = parentResult.posts[0]?.record.text ?? null;
          }
          rows.push({ platform, external_id: post.uri, post_url: `https://bsky.app/profile/${encodeURIComponent(post.author.did)}/post/${encodeURIComponent(rkey)}`, author_handle_hash: await hashAuthor(post.author.did), text: post.record.text, parent_text: parent, language, posted_at: post.record.createdAt, matched_phrases: matched, status: "pending" });
        }
      } else if (reddit) {
        const url = new URL("https://oauth.reddit.com/search");
        url.search = new URLSearchParams({ q: `"${phrase.phrase.replace(/"/g, "")}"`, sort: "new", t: "week", limit: "10", raw_json: "1" }).toString();
        const result = redditResponse.parse(await checkedFetch(url, { headers: { Authorization: `Bearer ${reddit.token}`, "User-Agent": reddit.agent } }));
        for (const child of result.data.children) {
          const post = child.data;
          const text = [post.title, post.selftext].filter(Boolean).join("\n\n");
          const matched = matchedPhrases(text, phrases.filter(p => p.language === phrase.language));
          if (!matched.length) continue;
          // Reddit search returns submissions, not comments; no parent exists for these records.
          rows.push({ platform, external_id: post.name, post_url: `https://www.reddit.com${post.permalink}`, author_handle_hash: post.author === "[deleted]" ? null : await hashAuthor(post.author), text, parent_text: null, language: null, posted_at: new Date(post.created_utc * 1000).toISOString(), matched_phrases: matched, status: "pending" });
        }
      }
      for (const row of rows) {
        const existing = collected.get(row.external_id);
        collected.set(row.external_id, existing ? { ...existing, matched_phrases: [...new Set([...(existing.matched_phrases ?? []), ...(row.matched_phrases ?? [])])] } : row);
      }
    }
    if (collected.size) {
      const result = await db.from("posts").upsert([...collected.values()], { onConflict: "platform,external_id", ignoreDuplicates: true }).select("id");
      if (result.error) throw result.error;
      inserted = result.data.length;
    }
    const saved = await db.from("collection_jobs").update({ cursor: (cursor + selected.length) % phrases.length, last_inserted: inserted, last_success_at: new Date().toISOString(), message: null }).eq("name", job).eq("lease_owner", owner);
    if (saved.error) throw saved.error;
    return { inserted, searched: selected.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Collection failed";
    await db.from("collection_jobs").update({ message }).eq("name", job).eq("lease_owner", owner);
    return { inserted, error: message };
  } finally {
    await db.from("collection_jobs").update({ lease_until: null, lease_owner: null }).eq("name", job).eq("lease_owner", owner);
  }
}