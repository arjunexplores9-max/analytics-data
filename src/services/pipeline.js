const RedditPost = require('../models/RedditPost');
const DailyDigest = require('../models/DailyDigest');
const { getRunConfig } = require('./config');
const { fetchSubredditPosts } = require('./redditClient');
const { scorePost, buildArticleIdea } = require('./scorer');

const runIngestionCycle = async () => {
  const config = getRunConfig();

  let rawPosts = [];
  for (const subreddit of config.subreddits) {
    const posts = await fetchSubredditPosts({
      subreddit,
      limit: config.fetchLimit,
      keywords: config.keywords,
    });
    rawPosts = rawPosts.concat(posts);
  }

  const uniqueById = new Map();
  for (const post of rawPosts) {
    if (post?.name) {
      uniqueById.set(post.name, post);
    }
  }

  const uniquePosts = Array.from(uniqueById.values());
  let inserted = 0;
  let updated = 0;

  for (const post of uniquePosts) {
    const scored = scorePost(post, {
      indiaKeywords: config.indiaKeywords,
      topicKeywords: config.keywords,
    });

    scored.articleIdea = buildArticleIdea(scored);

    const result = await RedditPost.updateOne(
      { redditId: scored.redditId },
      { ...scored, updatedAt: new Date() },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      inserted += 1;
    } else if (result.modifiedCount > 0 || result.matchedCount > 0) {
      updated += 1;
    }
  }

  return {
    runAt: new Date(),
    fetchedPosts: rawPosts.length,
    uniquePosts: uniquePosts.length,
    inserted,
    updated,
  };
};

const runDigestCycle = async () => {
  const config = getRunConfig();

  const started = new Date();
  const since = new Date(Date.now() - config.digestLookbackHours * 60 * 60 * 1000);

  const candidates = await RedditPost.find({
    fetchedAt: { $gte: since },
    trendScore: { $gte: config.minTrendScore },
  })
    .sort({ trendScore: -1, indiaRelevanceScore: -1 })
    .limit(config.maxDigestPosts)
    .lean();

  const filtered = candidates.filter((item) => item.indiaRelevanceScore >= config.minIndiaScore);

  const topPosts = candidates.slice(0, 10).map((post) => ({
    redditId: post.redditId,
    title: post.title,
    subreddit: post.subreddit,
    trendScore: post.trendScore,
    indiaRelevanceScore: post.indiaRelevanceScore,
    permalink: post.permalink,
  }));

  const articleIdeas = filtered.slice(0, config.maxDigestIdeas).map((post) => ({
    redditId: post.redditId,
    title: post.title,
    headline: (post.articleIdea && post.articleIdea.headline) || post.title,
    angle: (post.articleIdea && post.articleIdea.angle) || 'Build an India-focused take on this trend.',
    notes: (post.articleIdea && post.articleIdea.notes) || [],
    trendScore: post.trendScore,
    indiaRelevanceScore: post.indiaRelevanceScore,
  }));

  const date = started.toISOString().slice(0, 10);

  await DailyDigest.findOneAndUpdate(
    { date },
    {
      $set: {
        date,
        windowHours: config.digestLookbackHours,
        generatedAt: new Date(),
        totalPostsScanned: candidates.length,
        sourceCount: filtered.length,
        topPosts,
        articleIdeas,
      },
    },
    { upsert: true, new: true },
  );

  return {
    runAt: started.toISOString(),
    candidates: candidates.length,
    selectedForIdeas: filtered.length,
    topPostsCount: topPosts.length,
    articleIdeasCount: articleIdeas.length,
    digestDate: date,
  };
};

module.exports = {
  runIngestionCycle,
  runDigestCycle,
  getRunConfig,
};
