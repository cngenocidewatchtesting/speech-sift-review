import { createFileRoute, Link } from "@tanstack/react-router";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/about")({ head: () => pageMeta("About", "What Counter-Speech Desk does and how each feature works."), component: About });

const SECTIONS: { title: string; to?: "/analyze" | "/queue" | "/library" | "/watchlist" | "/import-words" | "/settings" | "/references"; body: string[] }[] = [
  { title: "Purpose", body: [
    "Counter-Speech Desk helps trained reviewers find hate speech and genocide-related content online, understand it in context, and respond with calm, factual counter-speech.",
    "The AI only suggests. Every decision and every reply is approved by a person. The app never posts anything on its own, and it never recommends removing or suppressing anyone's speech.",
    "Flagged posts are candidates for human review and platform reporting. They are not legal determinations.",
  ] },
  { title: "How it works, step by step", body: [
    "1. You list words and phrases to watch for (Watchlist and Import words).",
    "2. Every hour the app searches Bluesky for those phrases and saves matching public posts, with a link to each original.",
    "3. Claude (Anthropic's AI model) reads each post together with the post it replies to, and decides whether it is hate speech, how severe it is, who it targets, and what action fits: reply, skip or escalate.",
    "4. Where a reply fits, Claude drafts one. You edit it, approve it or reject it in the Review queue.",
    "5. Hate-speech findings are kept in the Library, where you can filter them and export reports.",
  ] },
  { title: "Analyze", to: "/analyze", body: [
    "Paste any post, optionally with the text it was replying to and a link to the original. Claude returns an analysis right away: category, target group, severity from 1 to 5, a context note, the recommended action and its reason, and a draft reply when a reply is appropriate.",
    "Use this for posts found by hand on any platform, including ones the app does not collect automatically.",
  ] },
  { title: "Review queue", to: "/queue", body: [
    "Replies: posts where Claude suggests a counter-speech reply. Read the post and its context, edit the draft if needed, then Approve or Reject. Rejecting requires a short note.",
    "Escalate: serious posts, such as incitement to genocide or support for genocide, that should be reported to the platform or another authority instead of answered. These never get a draft reply.",
    "Skipped: posts Claude judged not to need a response (for example news reporting, quotes, satire or criticism that is not hate speech). You can still check them.",
    "Approved: replies you have approved, with a button to copy the text. Posting it is up to you; the app does not publish.",
    "Incoming: collected posts not yet analyzed. Press Analyze to process one right away instead of waiting for the hourly run.",
  ] },
  { title: "Context labels", body: [
    "Every post is labelled as either an Original post or a Reply. For replies, the text it answers is shown above it under \"In response to\", so you always know what was being said.",
    "Claude's context note explains how it read the post, for example whether it was sarcastic, quoting someone, or reporting news. Quotes, reporting, counter-speech and satire are not treated as violations.",
    "Each post also shows the platform, language, date, the watchlist phrase that matched, and a link to the original so you can check it yourself.",
  ] },
  { title: "Library", to: "/library", body: [
    "All posts Claude identified as hate speech, searchable by text and filterable by language, category, target group, severity and platform.",
    "Export CSV downloads the current filtered list with the post link, platform, post text, whether it is an original or a reply, the text it responds to, category, target, severity, action, reason, review status and any reply.",
  ] },
  { title: "Watchlist", to: "/watchlist", body: [
    "The words and phrases the app searches for. Each has a language and a category tag. You can add, edit, switch off or delete them.",
    "A match only means a post is worth checking; it is never treated as proof of intent.",
  ] },
  { title: "Import words", to: "/import-words", body: [
    "Paste a whole dataset of words or phrases, or load a .txt or .csv file, and add them to the watchlist in one go.",
    "Use one entry per line. Optionally add language and category after commas: phrase,language,category. Lines without them use the defaults you choose. Repeats are removed and invalid lines are listed with the reason.",
    "Long lists are searched in rotating batches, so covering every phrase takes several hours.",
  ] },
  { title: "Settings", to: "/settings", body: [
    "Sources: Bluesky collection can be switched on or off. Reddit collection is built but switched off until approved Reddit API access is available.",
    "Rejected posts: rejected posts are deleted automatically after a set number of days (30 by default). Posts kept in the Library are never deleted by this.",
    "Processing status: when each collector and the AI last ran, how many posts are waiting, and any pause. If the AI pauses (for example because credits ran out), a Resume button appears once it can run again.",
    "API keys: boxes for the incoming-posts key (lets outside tools send posts in) and Reddit keys. Saved keys are never shown again. Only admins can change them.",
    "Reply safeguards: human approval is always required and automatic posting is disabled. This cannot be turned off.",
  ] },
  { title: "Automation (planned)", to: "/settings", body: [
    "Settings has an Automation section reserved for later: one-click posting of approved replies, scheduled trust-and-safety reports, faster analysis of new posts, and alerts for escalations.",
    "These options are shown but switched off until they are built. Even then, every reply still needs a person to approve it before it is sent.",
  ] },
  { title: "Automatic schedule", body: [
    "Every hour: search Bluesky for watchlist phrases, then have Claude analyze up to 10 waiting posts.",
    "Every day: delete rejected posts older than the retention period.",
  ] },
  { title: "Privacy and data", body: [
    "Only what is needed to review a post is stored: its text, the text it replies to, its link, platform, language and dates. Author profiles are not collected, and author names are scrambled before saving so they cannot be read back.",
    "Posts are sent to Claude for analysis through Lovable's AI service.",
  ] },
  { title: "Reference datasets (HateXplain and Measuring Hate Speech)", to: "/references", body: [
    "The app stores two research datasets of human-labelled posts, kept separate so you can always see which one a post came from.",
    "HateXplain (Mathew et al., 2021, CC BY 4.0): about 20,000 Twitter and Gab posts, each labelled hate speech, offensive or normal by three people.",
    "Measuring Hate Speech (Kennedy et al., 2020, CC BY 4.0): about 40,000 posts whose many annotator ratings are averaged into one verdict per post.",
    "Before Claude analyses a post, the app finds the 5 most similar posts across both datasets and shows Claude how humans labelled them, so its judgement is compared against human verdicts. Reviewers can open this list under each analysis, and browse all posts on the Reference posts page, filtered by dataset, verdict and targeted group. Every post is tagged with its dataset name there and in the comparison list.",
    "Frequent slurs highlighted by HateXplain annotators were also added to the Watchlist with the source tag \"hatexplain\".",
  ] },
  { title: "Sign-in and roles", body: [
    "Admins sign in with email and password and can change every setting, including API keys.",
    "Reviewers can sign in with the shared access code. Everyone using the code shares one account, so their decisions cannot be told apart.",
  ] },
];

function About() {
  return <div className="max-w-3xl space-y-10">
    <header className="space-y-2 border-b pb-6"><h1 className="text-4xl font-semibold tracking-tight">About Counter-Speech Desk</h1><p className="text-lg text-muted-foreground">What the program does and how every feature works.</p></header>
    {SECTIONS.map((s) => <section key={s.title} className="space-y-3">
      <div className="flex items-baseline justify-between gap-4"><h2 className="text-2xl font-semibold tracking-tight text-primary">{s.title}</h2>{s.to && <Link to={s.to} className="text-sm text-primary underline">Open</Link>}</div>
      {s.body.map((p) => <p key={p} className="leading-relaxed">{p}</p>)}
    </section>)}
  </div>;
}
