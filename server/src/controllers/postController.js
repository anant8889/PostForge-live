const Post = require('../models/Post');
const { ApiError } = require('../middleware/errorHandler');
const { validateVariant } = require('../utils/platformRules');

function checkVariantRules(variants = []) {
  const errors = variants.flatMap((v) => validateVariant(v.platform, v));
  if (errors.length) {
    throw new ApiError(400, 'Platform variant validation failed', errors);
  }
}

// GET /api/posts?status=draft&page=1&limit=20&from=&to=
async function listPosts(req, res, next) {
  try {
    const { status, from, to, page = 1, limit = 20 } = req.query;
    const query = { userId: req.userId };
    if (status) query.status = status;
    if (from || to) {
      query.scheduledDate = {};
      if (from) query.scheduledDate.$gte = new Date(from);
      if (to) query.scheduledDate.$lte = new Date(to);
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    const [posts, total] = await Promise.all([
      Post.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate('variants.mediaIds'),
      Post.countDocuments(query),
    ]);

    res.json({
      posts,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/posts/calendar?from=&to=  -- lightweight shape for calendar view
async function calendarPosts(req, res, next) {
  try {
    const { from, to } = req.query;
    if (!from || !to) throw new ApiError(400, 'from and to query params are required');

    const posts = await Post.find({
      userId: req.userId,
      scheduledDate: { $gte: new Date(from), $lte: new Date(to) },
    })
      .select('title status scheduledDate variants.platform')
      .sort({ scheduledDate: 1 });

    res.json({ posts });
  } catch (err) {
    next(err);
  }
}

async function getPost(req, res, next) {
  try {
    const post = await Post.findOne({ _id: req.params.id, userId: req.userId }).populate(
      'variants.mediaIds'
    );
    if (!post) throw new ApiError(404, 'Post not found');
    res.json({ post });
  } catch (err) {
    next(err);
  }
}

async function createPost(req, res, next) {
  try {
    const { title, baseContent, variants, status, scheduledDate, tags } = req.body;
    checkVariantRules(variants);

    const post = await Post.create({
      userId: req.userId,
      title,
      baseContent,
      variants,
      status: status || 'draft',
      scheduledDate: status === 'scheduled' ? scheduledDate : undefined,
      tags,
    });

    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
}

async function updatePost(req, res, next) {
  try {
    const post = await Post.findOne({ _id: req.params.id, userId: req.userId });
    if (!post) throw new ApiError(404, 'Post not found');
    if (post.status === 'published') {
      throw new ApiError(409, 'Cannot edit a published post');
    }

    const { title, baseContent, variants, status, scheduledDate, tags } = req.body;
    if (variants) checkVariantRules(variants);

    if (title !== undefined) post.title = title;
    if (baseContent !== undefined) post.baseContent = baseContent;
    if (variants !== undefined) post.variants = variants;
    if (tags !== undefined) post.tags = tags;

    if (status !== undefined) {
      post.status = status;
      post.scheduledDate = status === 'scheduled' ? scheduledDate : post.scheduledDate;
    } else if (scheduledDate !== undefined) {
      post.scheduledDate = scheduledDate;
    }

    await post.save();
    res.json({ post });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/posts/:id/autosave — lightweight, frequent, draft-only save.
// Doesn't run full variant validation so users can type mid-sentence
// past a platform limit and see a warning rather than a failed save.
async function autosavePost(req, res, next) {
  try {
    const { baseContent, variants, title } = req.body;
    const post = await Post.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId, status: 'draft' },
      {
        $set: {
          ...(title !== undefined ? { title } : {}),
          ...(baseContent !== undefined ? { baseContent } : {}),
          ...(variants !== undefined ? { variants } : {}),
          lastAutosaveAt: new Date(),
        },
      },
      { new: true, runValidators: false }
    );
    if (!post) throw new ApiError(404, 'Draft not found (only drafts can be autosaved)');
    res.json({ post, savedAt: post.lastAutosaveAt });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/posts/:id/reschedule — used by calendar drag-and-drop
async function reschedulePost(req, res, next) {
  try {
    const { scheduledDate } = req.body;
    if (!scheduledDate) throw new ApiError(400, 'scheduledDate is required');

    const post = await Post.findOne({ _id: req.params.id, userId: req.userId });
    if (!post) throw new ApiError(404, 'Post not found');
    if (post.status === 'published') throw new ApiError(409, 'Cannot reschedule a published post');

    post.scheduledDate = new Date(scheduledDate);
    post.status = 'scheduled';
    await post.save();
    res.json({ post });
  } catch (err) {
    next(err);
  }
}

// POST /api/posts/:id/publish — mocked immediate publish
async function publishPost(req, res, next) {
  try {
    const post = await Post.findOne({ _id: req.params.id, userId: req.userId });
    if (!post) throw new ApiError(404, 'Post not found');
    checkVariantRules(post.variants);

    const now = new Date();
    post.variants.forEach((v) => {
      v.published = true;
      v.publishedAt = now;
    });
    post.status = 'published';
    post.publishedAt = now;
    await post.save();

    res.json({ post });
  } catch (err) {
    next(err);
  }
}

async function deletePost(req, res, next) {
  try {
    const post = await Post.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!post) throw new ApiError(404, 'Post not found');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPosts,
  calendarPosts,
  getPost,
  createPost,
  updatePost,
  autosavePost,
  reschedulePost,
  publishPost,
  deletePost,
};
