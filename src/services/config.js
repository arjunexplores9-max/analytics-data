const DEFAULT_SUBREDDITS = [
  'india',
  'technology',
  'investing',
  'cryptocurrency',
  'CryptoCurrency',
  'finance',
  'IndianStreetBets',
  'WallStreetBets',
  'betting',
];

const DEFAULT_KEYWORDS = [
  'india',
  'indian',
  'upi',
  'crypto',
  'cryptocurrency',
  'ai',
  'artificial intelligence',
  'stocks',
  'trading',
  'finance',
  'betting',
  'forex',
];

const DEFAULT_INDIA_KEYWORDS = [
  'india',
  'indian',
  'mumbai',
  'delhi',
  'bangalore',
  'bengaluru',
  'chennai',
  'hyderabad', 'kolkata', 'pune', 'lucknow', 'nsei', 'sensex', 'nifty', 'rupee',
];

const splitCsv = (value, fallback = []) => {
  if (!value || typeof value !== 'string') {
    return [...fallback];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const num = (value, fallback) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    return fallback;
  }
  return parsed;
};

const getRunConfig = () => {
  const subreddits = splitCsv(process.env.SUBREDDITS, DEFAULT_SUBREDDITS).map((name) => name.toLowerCase());
  const keywords = splitCsv(process.env.KEYWORDS, DEFAULT_KEYWORDS).map((item) => item.toLowerCase());
  const indiaKeywords = splitCsv(process.env.INDIA_KEYWORDS, DEFAULT_INDIA_KEYWORDS).map((item) => item.toLowerCase());

  return {
    subreddits,
    keywords,
    indiaKeywords,
    fetchLimit: num(process.env.FETCH_LIMIT, 40),
    searchLimit: num(process.env.SEARCH_LIMIT, 20),
    fetchTimeRange: process.env.FETCH_TIME_RANGE || 'day',
    digestLookbackHours: num(process.env.DIGEST_LOOKBACK_HOURS, 24),
    minTrendScore: num(process.env.MIN_TREND_SCORE, 0),
    minIndiaScore: num(process.env.MIN_INDIA_SCORE, 1),
    maxDigestPosts: num(process.env.MAX_DIGEST_POSTS, 200),
    maxDigestIdeas: num(process.env.MAX_DIGEST_IDEAS, 20),
  };
};

module.exports = {
  getRunConfig,
};
