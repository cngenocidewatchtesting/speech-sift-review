# Skip Reddit for now

Reddit collection stays switched off. Bluesky keeps collecting every hour.

## Changes
1. Settings page: next to the Reddit switch, add a short note: "Needs approved Reddit API access, currently unavailable." Turn the switch off and disable it, so no one turns it on by accident.
2. Roadmap: mark the Reddit task as postponed by choice instead of blocked.
3. Leave the Reddit collector and its hourly schedule in place, so it can be switched on later without new work. While it's off, it does nothing.

## Technical details
- In `src/routes/_authenticated/settings.tsx`, disable the Reddit toggle when the Reddit credentials are missing, and show the note.
- No database or schedule changes.
