# Make your n-gram dataset import on the Import words page

## Why it fails today
Your file `refined_ngram_dict.csv` has 177 phrases, each with a score (for example `allah akbar,0.87`). Two things break the import:
1. **Line endings.** The file separates lines with an old-style ending that the page doesn't recognise. The page sees the whole file as one huge line, which is longer than a phrase may be, so it gets rejected.
2. **Score column.** The page expects the second column to be a language. It reads `0.87` as a language and rejects every row.

## Changes
1. Accept every common line ending (Windows, Mac and Linux).
2. Recognise `ngram` (and `keyword`) as a header row and skip it.
3. If the second column is a number, treat it as a score and ignore it. The language and category then come from the page's defaults (or from the next columns if present).
4. Add tests for these three cases, plus one that parses your exact file and expects 177 phrases.
5. Import your file in the browser to check that all 177 phrases reach the Watchlist.

## Things to know
- **Search time:** each hourly run searches 25 phrases, so one pass through all 182 phrases takes about 7–8 hours.
- **Broad phrases:** some phrases are very common, such as "married to", "the female", "blame the", "hate you" and "trailer park". They will match many harmless posts and use up the 100-a-day analysis limit on them. After the import you can switch these off or delete them on the Watchlist page.
- **Scores:** the scores in your file are not stored and not used.
- **Category:** all rows get the category chosen on the page (for example "hate_speech").
