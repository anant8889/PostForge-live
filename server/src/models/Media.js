const mongoose = require('mongoose');

// Media is referenced (not embedded) because the same asset can be reused
// across multiple posts/variants, and binary/large metadata shouldn't bloat
// the Post document that we read/write constantly (autosave, calendar drag).
const mediaSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String },
    type: { type: String, enum: ['image', 'video', 'gif'], required: true },
    altText: { type: String, maxlength: 500 },
    width: Number,
    height: Number,
    sizeBytes: Number,
    originalFilename: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
