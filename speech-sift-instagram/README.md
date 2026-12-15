# Speech Sift for Instagram

A Chrome extension that checks Instagram comments with the Speech Sift hate speech detection tool while you type, before you post.

## Install (developer mode)

1. Unzip this folder.
2. In Chrome, go to `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `speech-sift-instagram` folder.
4. Click the extension icon and enter your detection API address (and a key, if it needs one).
5. Open instagram.com, start typing a comment, and a result appears under the comment box.

## What the detection API needs to do

The extension sends:

```json
POST <your endpoint>
{ "text": "the comment being typed", "platform": "instagram", "source": "comment-draft" }
```

It understands responses that contain any of these fields:

- `flagged` or `is_hate_speech` (true/false)
- `score`, `toxicity` or `probability` (0 to 1)
- `label`, `category` or `classification`
- `explanation`, `reason` or `rationale`

If your API uses other names, edit `normalise()` in `background.js`.

## Limits

- Works in desktop Chrome (and Edge/Brave), not in the Instagram phone app.
- Instagram changes its page often. If the check stops appearing, update `isCommentBox()` in `content.js`.
- Comment text is sent to your detection API as people type, so only install it for people who know this.
