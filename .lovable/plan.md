# Getting Reddit collection working

You don't have a Reddit app yet, so Reddit collection stays switched off for now. Bluesky collection keeps running every hour.

## What you do (one time, about 10 minutes plus Reddit's review)
1. Sign in to Reddit with any account. The organisation's account works best.
2. Open https://www.reddit.com/prefs/apps and click "create another app".
3. Pick the type **script**. Give it a name, for example "Speech Review Library". For the redirect URL, enter `http://localhost:8080`. The app never uses it.
4. Reddit may ask you to request API access first under its Data API terms (https://support.reddithelp.com/hc/en-us/requests/new). Describe the project as non-commercial trust-and-safety research: it collects only matching posts, keeps no profiles and hashes author names.
5. Once the app exists, you'll see two values: the **client ID** (the short code under the app name) and the **secret**.
6. Tell me when you're done. Don't paste the values into the chat.

## What I do after that
1. Open the secure form for the client ID, secret and app name. The app name is something like `SpeechReviewLibrary/1.0 by your-reddit-username`.
2. Run one Reddit collection with a test phrase and check that new posts show up as pending.
3. Turn Reddit on in collection settings so the hourly schedule picks it up.

## Until then
- No code changes are needed. The Reddit collector is already built and stays off.
- The task stays open in the roadmap, waiting on Reddit credentials.
