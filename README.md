# Reddit Trend Intelligence (Node.js + MongoDB)

Starter backend for collecting Reddit activity, scoring trends, filtering India relevance, and generating article ideas.

## 1) Setup

1. Go to `/analytics-back-end`.
2. Install deps: `npm install`.
3. Create a Reddit script app and fill `.env` (copy from `.env.sample`).
4. Run local MongoDB (`mongod`) on `localhost`.
5. Start service: `npm run dev` or `npm start`.

## 2) Reddit app credentials (script app)

Create a Reddit app:

1. Open https://www.reddit.com/prefs/apps
2. Create app type: `script`
3. Note values:
   - `client_id`
   - `client_secret`
   - your Reddit `username`
   - your Reddit `password`
4. Use these in `.env` below.

## 3) Environment variables

Copy `.env.sample` to `.env` and fill:

- `MONGO_URI` local Mongo URI
- `PORT` API port
- Reddit auth vars (`REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USERNAME`, `REDDIT_PASSWORD`, `REDDIT_USER_AGENT`)
- `SUBREDDITS` comma-separated list
- `KEYWORDS` and `INDIA_KEYWORDS`
- `CRON_ENABLED=true` and schedule (`CRON_SCHEDULE`)

## 4) Run modes

- Start server: `npm run dev`
- One-time fetch + score: `npm run run-once`
- Pull only: `npm run fetch`
- Digest only: `npm run digest`

## 5) API endpoints

- `GET /health` - health check
- `GET /api/settings` - read active config
- `GET /api/posts?limit=50&minTrend=5&minIndia=3&topic=crypto`
- `GET /api/posts/:subreddit`
- `GET /api/digest/latest`
- `POST /api/jobs/run-fetch`
- `POST /api/jobs/run-digest`
- `POST /api/jobs/run-all`

## 6) What is happening in the scoring

- `trendScore` uses score, comments and age decay.
- `indiaRelevanceScore` counts India/topic keyword matches in title, text, flair, subreddit.
- Daily digest picks strongest trend posts and outputs generated article ideas for Indian angle.

## 7) Data models

- `RedditPost`: raw + scored content for each Reddit post
- `DailyDigest`: one digest document per day (or daily window date)

## 8) Next step (frontend)

When ready for Next.js:
- Poll `/api/posts` and `/api/digest/latest`.
- Build cards for trend score, India score, and copy-ready article idea text.
