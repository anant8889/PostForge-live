const mongoose = require('mongoose');
const Post = require('../models/Post');

// GET /api/analytics/overview
// Returns: counts by status, posts-per-week (last 12 weeks), and
// counts by platform (from the embedded variants array).
async function overview(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const twelveWeeksAgo = new Date();
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 7 * 12);

    const [statusCounts, perWeek, platformCounts, totals] = await Promise.all([
      // 1. Counts by status
      Post.aggregate([
        { $match: { userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
        { $sort: { status: 1 } },
      ]),

      // 2. Posts per week for the last 12 weeks, bucketed by ISO week.
      Post.aggregate([
        { $match: { userId, createdAt: { $gte: twelveWeeksAgo } } },
        {
          $group: {
            _id: {
              year: { $isoWeekYear: '$createdAt' },
              week: { $isoWeek: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            year: '$_id.year',
            week: '$_id.week',
            count: 1,
          },
        },
        { $sort: { year: 1, week: 1 } },
      ]),

      // 3. Counts by platform — unwind the embedded variants array first.
      Post.aggregate([
        { $match: { userId } },
        { $unwind: '$variants' },
        { $group: { _id: '$variants.platform', count: { $sum: 1 } } },
        { $project: { _id: 0, platform: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),

      // 4. Simple totals for headline cards.
      Post.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalScheduled: {
              $sum: { $cond: [{ $eq: ['$status', 'scheduled'] }, 1, 0] },
            },
            totalPublished: {
              $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] },
            },
            avgVariantsPerPost: { $avg: { $size: '$variants' } },
          },
        },
        { $project: { _id: 0 } },
      ]),
    ]);

    res.json({
      statusCounts,
      postsPerWeek: perWeek,
      platformCounts,
      totals: totals[0] || {
        totalPosts: 0,
        totalScheduled: 0,
        totalPublished: 0,
        avgVariantsPerPost: 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/analytics/upcoming — small helper for a "next 7 days" widget
async function upcoming(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const posts = await Post.aggregate([
      {
        $match: {
          userId,
          status: 'scheduled',
          scheduledDate: { $gte: now, $lte: in7Days },
        },
      },
      { $sort: { scheduledDate: 1 } },
      { $limit: 10 },
      {
        $project: {
          title: 1,
          scheduledDate: 1,
          platforms: '$variants.platform',
        },
      },
    ]);

    res.json({ posts });
  } catch (err) {
    next(err);
  }
}

module.exports = { overview, upcoming };
