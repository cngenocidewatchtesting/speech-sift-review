# Speech Sift for Instagram

A Chrome extension that adds a "Check with Speech Sift" button under Instagram comment boxes, so you can check a comment with the Speech Sift classifier before you post it. Checks only run when you click, because Speech Sift has a daily analysis budget.

## Install (developer mode)

1. Unzip this folder.
2. In Chrome, go to `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `speech-sift-instagram` folder.
4. Click the extension icon and enter the Speech Sift classify address (ending in `/api/public/classify`) and the API key.
5. Open instagram.com, type a comment, click **Check with Speech Sift**, and the result appears under the comment box.

## What the detection API needs to do

The extension sends:

```
POST /api/public/classify
x-api-key: <Speech Sift API key>
{ "text": "the comment", "platform": "instagram", "source": "comment-draft" }
```

It expects Speech Sift's monitor classification back:

```json
{ "flagged": true, "label": "hate_speech", "confidence": 0.82,
  "target_group": "...", "short_reason": "...", "is_counter_speech_or_reporting": false }
```

The route that answers this is in `server-route/classify.ts` (see below).

## Limits

- Works in desktop Chrome (and Edge/Brave), not in the Instagram phone app.
- Instagram changes its page often. If the check stops appearing, update `isCommentBox()` in `content.js`.
- Comment text is sent to your detection API as people type, so only install it for people who know this.
