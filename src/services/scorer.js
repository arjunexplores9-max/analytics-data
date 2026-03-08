const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchCount = (text, keyword) => {
  const normalized = String(text || '').toLowerCase();
  const escaped = escapeRegex(keyword.toLowerCase());
  const pattern = keyword.includes(' ') ? new RegExp(escaped, 'gi') : new RegExp(`\\b${escaped}\\b`, 'gi');
  const matches = normalized.match(pattern);
  return matches ? matches.length : 0;
};

const buildSignals = (post, keywords) => {
  const sourceText = `${post.title || ''} ${post.selftext || ''} ${post.flairText || ''} ${post.subreddit}`.toLowerCase();
  const signals = [];

  for (const keyword of keywords) {
    const count = matchCount(sourceText, keyword);
    if (count > 0) {
      signals.push({ keyword, count });
    }
  }

  const uniqueSignals = [];
  for (const signal of signals) {
    if (!uniqueSignals.find((item) => item.keyword === signal.keyword)) {
      uniqueSignals.push(signal);
    }
  }

  return uniqueSignals;
};

const scorePost = (post, { indiaKeywords, topicKeywords }) => {
  const createdAtUtc = new Date(post.created_utc * 1000);
  const ageHours = Math.max((Date.now() - createdAtUtc.getTime()) / 36e5, 0.08);

  const upvotes = Math.max(0, Number(post.score || 0));
  const comments = Math.max(0, Number(post.num_comments || 0));
  const engagement = (upvotes * 0.6) + (comments * 2.2) + 1;
  const trendScore = Number((engagement / Math.pow(1 + ageHours, 0.75)).toFixed(2));

  const indiaSignals = buildSignals(post, indiaKeywords);
  const topicSignals = buildSignals(post, topicKeywords);

  const indiaSignalStrength = indiaSignals.reduce((sum, item) => sum + item.count, 0);
  const topicSignalStrength = topicSignals.reduce((sum, item) => sum + item.count, 0);

  const indiaRelevanceScore = Number(
    (indiaSignalStrength * 2 + topicSignalStrength * 1.2 + (comments * 0.4)).toFixed(2),
  );

  const matchedKeywords = [
    ...indiaSignals.map((x) => `india:${x.keyword}`),
    ...topicSignals.map((x) => `topic:${x.keyword}`),
  ];

  const topSignals = [...indiaSignals, ...topicSignals]
    .sort((a, b) => b.count - a.count)
    .map((entry) => entry.keyword)
    .slice(0, 15);

  return {
    redditId: post.name,
    source: 'reddit',
    subreddit: post.subreddit.toLowerCase(),
    title: post.title,
    author: post.author || '',
    score: upvotes,
    upvotes,
    numComments: comments,
    createdAtUtc,
    url: post.url || '',
    permalink: post.permalink || '',
    selftext: post.selftext || '',
    isSelf: Boolean(post.is_self),
    flairText: post.link_flair_text || '',
    topicSignals: topSignals,
    trendScore,
    indiaRelevanceScore,
    matchedKeywords,
  };
};

const buildArticleIdea = (post) => {
  const anglePart = post.topicSignals.length
    ? `Tie the story to ${post.topicSignals[0]}`
    : 'Focus on user impact in India';

  return {
    headline: `Article idea: ${post.title.slice(0, 100)}`,
    angle: `${anglePart}. Build a 3-part article: what happened, why India matters, and what likely happens next in the next 24-72 hours.`,
    notes: [
      `Subreddit context: ${post.subreddit}`,
      `Potential sources: comments, follow-up posts, and official statements`,
      `Angle: Explain regulation, consumer behavior, and investor sentiment in India`,
    ],
  };
};

module.exports = {
  scorePost,
  buildArticleIdea,
};
