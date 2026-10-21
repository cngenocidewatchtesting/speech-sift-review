# Fix Bluesky "Original post" links

## What I found
- The posts still exist on Bluesky. I checked one directly with Bluesky's official service and it came back.
- The links the app saves are written in a scrambled form: the colons in the author's ID are turned into codes (`did%3Aplc%3A…` instead of `did:plc:…`). Bluesky's website most likely can't read that form, so it can't find the post. This is the probable cause, but I haven't confirmed it in a browser yet; step 1 does that.
- A smaller cause: some authors hide their posts from people who aren't signed in, and some posts get deleted after they're collected.

## Steps
1. Open one saved link both ways in a browser (the current form and the plain form) to confirm which one works.
2. Change the Bluesky collector so new links use the plain form, like `https://bsky.app/profile/did:plc:…/post/…`.
3. Fix every link already saved, so the posts in the queue and Library open correctly.
4. Next to the link, add a note: "If the post doesn't load, sign in to Bluesky. The author may limit who can see it, or it may have been deleted."
5. Open several fixed links in the browser to check that they show the right post.

## Technical details
- In `collection.server.ts`, remove `encodeURIComponent` around the DID; the rkey stays as it is.
- One-off data fix: `update posts set post_url = replace(post_url, '%3A', ':') where platform='bluesky' and post_url like '%did\%3A%'`.
- CSV and reports read `post_url` directly, so they're fixed automatically.
