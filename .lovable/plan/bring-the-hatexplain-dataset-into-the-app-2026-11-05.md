# Bring the HateXplain dataset into the app

HateXplain is a free research dataset from GitHub. It has about 20,000 posts. For each post, three people chose a label (hate speech, offensive or normal) and highlighted the words that made it hateful. We will use it in two ways.

## 1. Search words for the Watchlist
- Download the dataset and keep only the posts most people labelled hate speech.
- Count the words and short phrases that people highlighted most often.
- Drop very common harmless words ("the", "you", "people", "white" on its own) and anything already on the Watchlist.
- Add the top phrases (about 150) to the Watchlist under the tag "HateXplain", in English, with the category "hate speech".
- You can switch any phrase off on the Watchlist page afterwards.

## 2. Full dataset as a reference for Claude
- Store all of HateXplain (about 20,000 posts, their labels and highlighted words) in the background. It doesn't appear in the queue or the library and doesn't use the daily AI limit.
- When a new post is analysed, the app looks up the 5 most similar HateXplain posts, whatever their labels, and shows them to Claude with the human verdicts. Claude then judges the new post by comparing it with how people labelled those similar posts.
- The analysis records which reference posts were used, so reviewers can see what Claude compared against.
- Finding similar posts uses no AI, so it costs nothing. Each analysis gets slightly longer, roughly 10–20% more credits per post. The 100-a-day limit stays.

## Things to know
- HateXplain is English only, and its posts come from Twitter and Gab in 2019–2020.
- Some of its slang is dated or US-specific, which is why only frequent, clearly hateful phrases get added.
- The dataset may be reused if credited, and the About page will name it as a source.

## Technical details
- Source: `hate-alert/HateXplain` `Data/dataset.json`. A one-off script in /tmp counts rationale-marked 1–3-grams in posts where at least 2 of 3 annotators chose `hatespeech`, filters stopwords and existing phrases, and writes a CSV.
- Insert the CSV through the existing watchlist upsert (phrase, language, category). If there is no tag/source column yet, add a small migration with a nullable `source` text column.
- Migration: `reference_posts` table (source, external_id, text, majority_label, rationale_tokens, target groups), staff read-only RLS, plus a `pg_trgm` GIN index. RPC `similar_reference_posts(text, k)` returns the top-k by trigram similarity.
- One-off loader script inserts the ~20k rows in batches through the service role.
- `classify.server.ts` (all entry points, including Analyze) calls the RPC and adds a "Reference examples" block to the prompt. The reference ids are saved in a new nullable `reference_ids` column on `analyses`, and the review card shows them in a collapsible list.
- Tests: prompt builder includes references and stays the same when there are none; the output schema is unchanged.
