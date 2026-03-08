const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cron = require('node-cron');

const RedditPost = require('./src/models/RedditPost');
const DailyDigest = require('./src/models/DailyDigest');
const {
  runIngestionCycle,
  runDigestCycle,
  getRunConfig,
} = require('./src/services/pipeline');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'reddit-trend-intel' });
});

app.get('/api/settings', (_req, res) => {
  const config = getRunConfig();
  res.json({
    subreddits: config.subreddits,
    keywords: config.keywords,
    fetchLimit: config.fetchLimit,
    searchLimit: config.searchLimit,
    digestLookbackHours: config.digestLookbackHours,
  });
});

app.get('/api/posts', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 200);
    const minTrend = Number(req.query.minTrend || 0);
    const minIndia = Number(req.query.minIndia || 0);
    const topic = (req.query.topic || '').toLowerCase().trim();

    const filter = {
      trendScore: { $gte: minTrend },
      indiaRelevanceScore: { $gte: minIndia },
    };

    if (topic) {
      filter.topicSignals = topic;
    }

    const posts = await RedditPost.find(filter)
      .sort({ trendScore: -1, fetchedAt: -1 })
      .limit(limit)
      .lean();

    res.json({ success: true, count: posts.length, data: posts });
  } catch (error) {
    console.error('Error fetching posts', error);
    res.status(500).json({ success: false, error: 'Failed to load posts' });
  }
});

app.get('/api/posts/:subreddit', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 200);
    const subreddit = req.params.subreddit.toLowerCase();

    const posts = await RedditPost.find({ subreddit })
      .sort({ trendScore: -1, fetchedAt: -1 })
      .limit(limit)
      .lean();

    res.json({ success: true, subreddit, count: posts.length, data: posts });
  } catch (error) {
    console.error('Error fetching subreddit posts', error);
    res.status(500).json({ success: false, error: 'Failed to load subreddit posts' });
  }
});

app.get('/api/digest/latest', async (_req, res) => {
  try {
    const latest = await DailyDigest.findOne().sort({ date: -1 }).lean();

    if (!latest) {
      return res.json({
        success: true,
        data: null,
        message: 'No digest generated yet. Run /api/jobs/run-all first.',
      });
    }

    res.json({ success: true, data: latest });
  } catch (error) {
    console.error('Error loading digest', error);
    res.status(500).json({ success: false, error: 'Failed to load digest' });
  }
});

app.post('/api/jobs/run-fetch', async (_req, res) => {
  try {
    const result = await runIngestionCycle();
    res.json({ success: true, job: 'run-fetch', result });
  } catch (error) {
    console.error('Error during run-fetch', error);
    res.status(500).json({ success: false, error: 'Failed to run fetch job' });
  }
});

app.post('/api/jobs/run-digest', async (_req, res) => {
  try {
    const result = await runDigestCycle();
    res.json({ success: true, job: 'run-digest', result });
  } catch (error) {
    console.error('Error during run-digest', error);
    res.status(500).json({ success: false, error: 'Failed to run digest job' });
  }
});

app.post('/api/jobs/run-all', async (_req, res) => {
  try {
    const fetchResult = await runIngestionCycle();
    const digestResult = await runDigestCycle();
    res.json({
      success: true,
      job: 'run-all',
      fetchResult,
      digestResult,
    });
  } catch (error) {
    console.error('Error during run-all', error);
    res.status(500).json({ success: false, error: 'Failed to run full pipeline' });
  }
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const startScheduler = () => {
  const schedule = process.env.CRON_SCHEDULE || '0 9 * * *';
  const timezone = process.env.CRON_TIMEZONE || 'Asia/Kolkata';

  if (process.env.CRON_ENABLED !== 'true') {
    console.log('Cron disabled. Set CRON_ENABLED=true to enable daily runs.');
    return;
  }

  cron.schedule(
    schedule,
    async () => {
      console.log(`Cron running at ${new Date().toISOString()}`);
      try {
        await runIngestionCycle();
        await runDigestCycle();
      } catch (error) {
        console.error('Cron job error', error);
      }
    },
    { timezone },
  );

  console.log(`Cron enabled: ${schedule} (${timezone})`);
};

const startServer = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI is required in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');

    startScheduler();

    app.listen(PORT, () => {
      console.log(`Reddit trend service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start service', error);
    process.exit(1);
  }
};

const runCli = async () => {
  const args = new Set(process.argv.slice(2));
  const hasCliArg = args.size > 0;

  try {
    await mongoose.connect(process.env.MONGO_URI);
    if (args.has('--fetch-only')) {
      const result = await runIngestionCycle();
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    }
    if (args.has('--digest-only')) {
      const result = await runDigestCycle();
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    }
    if (args.has('--run-once')) {
      const fetchResult = await runIngestionCycle();
      const digestResult = await runDigestCycle();
      console.log(JSON.stringify({ fetchResult, digestResult }, null, 2));
      process.exit(0);
    }

    if (args.has('--config')) {
      console.log(JSON.stringify(getRunConfig(), null, 2));
      process.exit(0);
    }

    if (!hasCliArg) {
      await startServer();
    }
  } catch (error) {
    console.error('CLI run failed', error);
    process.exit(1);
  }
};

runCli();
