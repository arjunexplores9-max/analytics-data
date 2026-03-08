const mongoose = require('mongoose');

const articleIdeaSchema = new mongoose.Schema(
  {
    headline: { type: String, required: true },
    angle: { type: String, required: true },
    notes: { type: [String], default: [] },
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    redditId: { type: String, required: true, unique: true, index: true },
    source: { type: String, required: true, trim: true },
    subreddit: { type: String, required: true, index: true, trim: true, lowercase: true },
    title: { type: String, required: true },
    author: { type: String, default: '' },
    score: { type: Number, default: 0 },
    upvotes: { type: Number, default: 0 },
    numComments: { type: Number, default: 0 },
    createdAtUtc: { type: Date, required: true },
    url: { type: String, default: '' },
    permalink: { type: String, default: '' },
    selftext: { type: String, default: '' },
    isSelf: { type: Boolean, default: false },
    flairText: { type: String, default: '' },
    topicSignals: { type: [String], default: [] },
    trendScore: { type: Number, default: 0, index: true },
    indiaRelevanceScore: { type: Number, default: 0, index: true },
    matchedKeywords: { type: [String], default: [] },
    articleIdea: { type: articleIdeaSchema, default: null },
    fetchedAt: { type: Date, default: Date.now, index: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

postSchema.pre('save', function nextTimestamp(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('RedditPost', postSchema);
