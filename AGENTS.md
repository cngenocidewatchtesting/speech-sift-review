<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Speech Review Library
- Ordinary data access uses the generated browser client and role-required RLS; authenticated analysis server functions validate staff roles before privileged AI work.
- Library entries are created only by the `review_to_library` DB trigger on confirm reviews; never insert them from the app.
- Signup trigger gives every new user `reviewer`; the first user ever also gets `admin`.
- External ingestion and single-post classification use TanStack public server routes guarded by INGEST_API_KEY; scheduled collectors, classification and retention use the generated managed cron authenticator, never Edge Functions.
- Claude is called via the Lovable AI Gateway /v1/messages with LOVABLE_API_KEY (no Anthropic key); classification failures are logged and leave the post unclassified.
- Access-code login: server fn in src/lib/pin-login.functions.ts signs into one shared reviewer account (password in SHARED_REVIEWER_PASSWORD secret) and returns a session; the code is never a real account password.
- Monitoring labels are authoritative in new review, report and statistics views; legacy enum categories remain compatibility fields so historic entries keep working.
- Scheduled collection rotates a bounded phrase batch, and all classification entry points share a durable database lease and pause state to prevent overlapping AI calls and denied-job replay.
- Rejected-post retention is a bounded database cleanup function called daily; confirmed-library references are excluded and dependent classifications/reviews are removed before eligible posts.
- Counter-speech analyses use a separate additive table to preserve historical evidence; database validation blocks non-reply drafts and requires a reviewer for approval. No publishing endpoint exists.
- HateXplain lives in reference_posts (loaded once via cron-authenticated /api/public/load-references); classifyPost adds the 5 trigram-nearest references to Claude's input and saves reference_ids — lookup failures never block analysis.
- Trends reads staff-guarded database aggregates for collected totals and period counts, not individual collected posts, to keep history loading bounded as collection grows.
