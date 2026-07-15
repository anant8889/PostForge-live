const mongoose = require('mongoose');
const { PLATFORMS } = require('../utils/platformRules');

const { Schema } = mongoose;

// A platform variant is embedded because it's always read/written together
// with its parent post (composer loads/saves the whole set at once), it has
// no independent lifecycle, and there's no cross-post querying need for it.
const variantSchema = new Schema(
  {
    platform: { type: String, enum: PLATFORMS, required: true },
    content: { type: String, required: true, maxlength: 5000 },
    mediaIds: [{ type: Schema.Types.ObjectId, ref: 'Media' }],
    hashtags: [{ type: String, trim: true, maxlength: 50 }],
    linkUrl: { type: String, trim: true },
    // per-variant publish bookkeeping (mocked publishing)
    published: { type: Boolean, default: false },
    publishedAt: { type: Date },
    publishError: { type: String },
  },
  { _id: false }
);

const postSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, trim: true, maxlength: 200, default: '' },
    baseContent: { type: String, trim: true, maxlength: 5000 }, // the "master" draft text
    variants: {
      type: [variantSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: 'A post must have at least one platform variant',
      },
    },
    status: {
      type: String,
      // 'publishing' is a short-lived transient state used by the scheduler
      // to atomically claim a due post and prevent double-publishing.
      enum: ['draft', 'scheduled', 'publishing', 'published', 'failed'],
      default: 'draft',
      index: true,
    },
    scheduledDate: { type: Date, index: true },
    publishedAt: { type: Date },
    lastAutosaveAt: { type: Date },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

// Compound indexes for the queries this app actually runs:
// - dashboard/list: "my posts of status X, most recent first"
postSchema.index({ userId: 1, status: 1, createdAt: -1 });
// - scheduler sweep: "posts due to publish"
postSchema.index({ status: 1, scheduledDate: 1 });
// - calendar view: "my posts within a date range"
postSchema.index({ userId: 1, scheduledDate: 1 });

postSchema.pre('validate', function preValidate(next) {
  // scheduled posts must have a future(ish) scheduledDate
  if (this.status === 'scheduled' && !this.scheduledDate) {
    return next(new Error('scheduledDate is required when status is "scheduled"'));
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
