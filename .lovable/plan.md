# Bring the HateXplain dataset into the app

HateXplain is a free research dataset from GitHub. It has about 20,000 posts. For each post, three people chose a label (hate speech, offensive or normal) and highlighted the words that made it hateful. We will use it in two ways.

## 1. Search words for the Watchlist
- Download the dataset and keep only the posts most people labelled hate speech.
- Count the words and short phrases that people highlighted most often.
- Drop very common harmless words ("the", "you", "people", "white" on its own) and anything already on the Watchlist.
- Add the top phrases (about 150) to the Watchlist under the tag "HateXplain", in English, with the category "hate speech".
- You can switch any phrase off on the Watchlist page afterwards.

## 2. Examples Claude learns from
- Pick about 12 short, clearly labelled HateXplain posts: some hate speech, some offensive but not hate, and some normal posts that use slurs in a harmless way.
- Add them to Claude's instructions as worked examples, so it judges new posts the same way the human labellers did.
- Each analysis gets a bit longer, so expect each post to cost roughly 10–20% more credits. The 100-a-day limit stays.

## Things to know
- HateXplain is English only, and its posts come from Twitter and Gab in 2019–2020.
- Some of its slang is dated or US-specific, which is why only frequent, clearly hateful phrases get added.
- The dataset may be reused if credited, and the About page will name it as a source.

## Technical details
- Source: `hate-alert/HateXplain` `Data/dataset.json`. A one-off script in /tmp counts rationale-marked 1–3-grams in posts where at least 2 of 3 annotators chose `hatespeech`, filters stopwords and existing phrases, and writes a CSV.
- Insert the CSV through the existing watchlist upsert (phrase, language, category). If there is no tag/source column yet, add a small migration with a nullable `source` text column.
- Store the few-shot examples in `src/lib/hatexplain-examples.ts` and add them to the classification prompt in `classify.server.ts`. Tests check that the examples are included and the output schema is unchanged.
