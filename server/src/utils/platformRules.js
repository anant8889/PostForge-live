// Central source of truth for platform-specific constraints.
// Keeping this in one place means the Mongoose schema, controllers,
// and the React composer can all import consistent limits.

const PLATFORMS = ['twitter', 'linkedin', 'instagram'];

const PLATFORM_RULES = {
  twitter: {
    label: 'Twitter / X',
    maxChars: 280,
    maxMedia: 4,
    supportsLinks: true,
    hashtagRecommended: 2,
  },
  linkedin: {
    label: 'LinkedIn',
    maxChars: 3000,
    maxMedia: 9,
    supportsLinks: true,
    hashtagRecommended: 5,
  },
  instagram: {
    label: 'Instagram',
    maxChars: 2200,
    maxMedia: 10,
    supportsLinks: false, // links in captions aren't clickable on IG
    hashtagRecommended: 30,
  },
};

function validateVariant(platform, variant) {
  const rules = PLATFORM_RULES[platform];
  const errors = [];
  if (!rules) {
    errors.push(`Unknown platform: ${platform}`);
    return errors;
  }
  if (!variant.content || !variant.content.trim()) {
    errors.push(`${platform}: content is required`);
  } else if (variant.content.length > rules.maxChars) {
    errors.push(
      `${platform}: content exceeds ${rules.maxChars} characters (has ${variant.content.length})`
    );
  }
  if (variant.mediaIds && variant.mediaIds.length > rules.maxMedia) {
    errors.push(`${platform}: max ${rules.maxMedia} media items allowed`);
  }
  return errors;
}

module.exports = { PLATFORMS, PLATFORM_RULES, validateVariant };
