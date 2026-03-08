const mongoose = require('mongoose');

const topPostSchema = new mongoose.Schema(
  {
    redditId: { type: String, required: true },
    title: { type: String, required: true },
    subreddit: { type: String, required: true },
    trendScore: { type: Number, default: 0 },
    indiaRelevanceScore: { type: Number, default: 0 },
    permalink: { type: String, default: '' },
  },
  { _id: false },
);

const articleIdeaSchema = new mongoose.Schema(
  {
    redditId: { type: String, required: true },
    title: { type: String, required: true },
    headline: { type: String, required: true },
    angle: { type: String, required: true },
    notes: { type: [String], default: [] },
    trendScore: { type: Number, default: 0 },
    indiaRelevanceScore: { type: Number, default: 0 },
  },
  { _id: false },
);

const digestSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true, index: true },
    windowHours: { type: Number, required: true },
    generatedAt: { type: Date, default: Date.now },
    totalPostsScanned: { type: Number, default: 0 },
    sourceCount: { type: Number, default: 0 },
    topPosts: { type: [topPostSchema], default: [] },
    articleIdeas: { type: [articleIdeaSchema], default: [] },
  },
  { timestamps: true },
);

module.exports = mongoose.model('DailyDigest', digestSchema);
