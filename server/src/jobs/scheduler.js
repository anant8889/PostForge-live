const cron = require('node-cron');
const Post = require('../models/Post');
const { validateVariant } = require('../utils/platformRules');

const SWEEP_CRON = process.env.SCHEDULER_CRON || '* * * * *'; // every minute
let task = null;
let running = false; // guards against overlapping runs if a sweep takes >1 tick

/**
 * Finds posts whose scheduledDate has passed and are still "scheduled",
 * then "publishes" them (mocked: no real platform API calls — we just
 * flip status/variant flags). Uses findOneAndUpdate in a loop with an
 * optimistic status guard so two scheduler instances can't double-publish
 * the same post.
 */
async function sweepDuePosts() {
  if (running) return { processed: 0, skipped: 'already running' };
  running = true;
  let processed = 0;
  let failed = 0;

  try {
    const due = await Post.find({
      status: 'scheduled',
      scheduledDate: { $lte: new Date() },
    }).select('_id variants');

    for (const stub of due) {
      // Re-fetch + atomic claim: only proceed if still "scheduled" at update time.
      const post = await Post.findOneAndUpdate(
        { _id: stub._id, status: 'scheduled' },
        { $set: { status: 'publishing' } }, // transient state prevents double-pickup
        { new: true }
      );
      if (!post) continue; // another worker already claimed it

      const errors = post.variants.flatMap((v) => validateVariant(v.platform, v));
      const now = new Date();

      if (errors.length) {
        post.status = 'failed';
        post.variants.forEach((v) => {
          v.publishError = errors.join('; ');
        });
        failed += 1;
      } else {
        post.status = 'published';
        post.publishedAt = now;
        post.variants.forEach((v) => {
          v.published = true;
          v.publishedAt = now;
        });
        processed += 1;
      }

      await post.save();
    }
  } catch (err) {
    console.error('[scheduler] sweep error', err);
  } finally {
    running = false;
  }

  if (processed || failed) {
    console.log(`[scheduler] sweep complete: published=${processed} failed=${failed}`);
  }
  return { processed, failed };
}

function startScheduler() {
  if (task) return task;
  task = cron.schedule(SWEEP_CRON, sweepDuePosts);
  console.log(`[scheduler] started with cron "${SWEEP_CRON}"`);
  return task;
}

function stopScheduler() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { startScheduler, stopScheduler, sweepDuePosts };
