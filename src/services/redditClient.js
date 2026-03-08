const axios = require('axios');
const { getRunConfig } = require('./config');

let tokenCache = {
  token: null,
  expiresAt: 0,
};

const normalizePost = (child) => {
  const data = child?.data || child;
  return {
    name: data.name,
    id: data.id,
    title: data.title || '',
    author: data.author || '',
    score: data.score || 0,
    num_comments: data.num_comments || 0,
    created_utc: data.created_utc || 0,
    subreddit: data.subreddit || '',
    selftext: data.selftext || '',
    url: data.url || '',
    permalink: data.permalink ? `https://www.reddit.com${data.permalink}` : '',
    is_self: data.is_self || false,
    link_flair_text: data.link_flair_text || '',
  };
};

const requestToken = async () => {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const username = process.env.REDDIT_USERNAME;
  const password = process.env.REDDIT_PASSWORD;

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error('Missing Reddit API env vars: REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const params = new URLSearchParams();
  params.set('grant_type', 'password');
  params.set('username', username);
  params.set('password', password);

  const response = await axios.post('https://www.reddit.com/api/v1/access_token', params.toString(), {
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': process.env.REDDIT_USER_AGENT || 'reddit-intelligence/1.0',
    },
    timeout: 15000,
  });

  const token = response?.data?.access_token;
  const expiresIn = response?.data?.expires_in || 3600;

  if (!token) {
    throw new Error('Could not retrieve Reddit API token');
  }

  tokenCache = {
    token,
    expiresAt: Date.now() + (expiresIn - 120) * 1000,
  };

  return token;
};

const getToken = async () => {
  if (tokenCache.token && tokenCache.expiresAt > Date.now()) {
    return tokenCache.token;
  }

  return requestToken();
};

const fetchFromPath = async (path, params = {}) => {
  const token = await getToken();

  const { data } = await axios.get(`https://oauth.reddit.com${path}`, {
    params,
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': process.env.REDDIT_USER_AGENT || 'reddit-intelligence/1.0',
    },
    timeout: 20000,
  });

  const children = data?.data?.children || [];
  return children.map(normalizePost);
};

const getKeywordVariations = (keywords) => {
  const set = new Set(keywords.map((k) => k.toLowerCase().trim()).filter(Boolean));
  const out = [];
  for (const key of set) {
    out.push(key);
    if (key === 'ai') {
      out.push('artificial intelligence');
    }
    if (key === 'finance') {
      out.push('financial');
    }
  }
  return Array.from(new Set(out));
};

const fetchSubredditPosts = async ({ subreddit, limit, keywords }) => {
  const config = getRunConfig();
  const fetchLimit = limit || config.fetchLimit;
  const time = config.fetchTimeRange;

  const top = await fetchFromPath(`/r/${subreddit}/top`, {
    limit: fetchLimit,
    t: time,
  });

  if (!Array.isArray(keywords) || keywords.length === 0) {
    return top;
  }

  const query = getKeywordVariations(keywords).join(' OR ');
  const search = await fetchFromPath(`/r/${subreddit}/search`, {
    q: query,
    restrict_sr: true,
    sort: 'top',
    t: time,
    limit: Math.min(fetchLimit, config.searchLimit),
  });

  const merged = new Map();
  for (const post of [...top, ...search]) {
    merged.set(post.name, post);
  }

  return Array.from(merged.values());
};

module.exports = {
  fetchSubredditPosts,
};
