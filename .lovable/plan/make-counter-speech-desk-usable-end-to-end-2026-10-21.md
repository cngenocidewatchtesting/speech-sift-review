# Make Counter-Speech Desk usable end to end

## Where things stand
- Analysis works when you paste a post on the Analyze page.
- 27 collected Bluesky posts are still waiting for the AI, and the posts analyzed by the old review flow have no reply drafts, so the Replies tab is empty.
- The AI handles only 3 posts per hour, so the backlog clears slowly.

## Steps
1. **Clear the backlog now**: run the AI on all waiting Bluesky posts once, then raise the hourly batch from 3 to 10 posts.
2. **Re-check older posts**: send the posts handled by the old flow through the new analysis so they get categories, an action, and a reply draft where suitable.
3. **Test the full flow in the browser**: open the Replies tab, edit and approve one reply, reject one, then confirm it shows on the Library page with its Bluesky link and appears in the CSV download.
4. **Report what you'll see**: how many replies, escalations, and skipped posts are waiting.

## Still on you (optional)
- Reddit stays off until you get approved Reddit API access.
- Outside tools can only send posts in after you add the ingestion key.

## Technical details
- Use `classifyPendingPosts` with a larger limit; change the limit in `classify.server.ts`.
- Reprocess posts with status `classified`/`escalated` and no `analyses` row, using the existing lease so runs don't overlap.
- Playwright run signed in through the access code.
