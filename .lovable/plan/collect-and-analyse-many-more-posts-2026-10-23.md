# Collect and analyse many more posts

## Why so few posts
- **The hourly Bluesky search stopped.** It last ran on Oct 21. Nothing new has come in for 2 days, so you have only 48 posts in total.
- **The search is very narrow.** There are only 5 watchlist phrases. Each run takes 10 results per phrase, so at most 50 posts an hour.
- **Analysis is limited to 10 posts an hour.**

## Steps
1. **Restart the hourly collection.** Find out why the schedule stopped, fix it, and confirm that a new run brings in posts.
2. **Search wider.** Search every watchlist phrase on each run instead of 5, and fetch up to 50 results per phrase instead of 10. Each run continues from where the last one stopped, so posts aren't missed.
3. **Analyse more.** Raise analysis to about 50 posts per run and run it every 15 minutes. Add a daily cap (about 1,000 posts) to keep AI costs predictable. You'll be able to change the cap in Settings.
4. **Show progress in Settings:** when collection last ran, how many posts came in and how many are waiting.
5. **Suggest more phrases.** More watchlist phrases, including other languages, will bring in the most new posts. You can paste lists on the Import words page.

## Trade-offs
- More posts means higher AI usage and more posts for reviewers to work through. Most matches will be skipped as harmless, such as news, history or people opposing hate.
- Bluesky's public search limits how fast we can search. If it starts refusing requests, the app waits and tries again on the next run.

## Technical details
- Inspect the cron jobs for collect-bluesky and classify-pending (pg_cron/net logs). Re-create them with the managed cron authenticator if they're missing or failing.
- `collection.server.ts`: loop all phrases, use `limit: "50"` and the `cursor` param, and back off on 429.
- `classify.server.ts`: batch of 50, plus a daily-cap setting column in `collection_settings`.
