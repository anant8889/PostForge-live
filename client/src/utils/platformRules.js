// Mirrors server/src/utils/platformRules.js so the composer can show
// live character counts / limit warnings without a round trip.
export const PLATFORM_RULES = {
  twitter: { label: 'Twitter / X', color: '#1d9bf0', maxChars: 280, maxMedia: 4, supportsLinks: true },
  linkedin: { label: 'LinkedIn', color: '#0a66c2', maxChars: 3000, maxMedia: 9, supportsLinks: true },
  instagram: { label: 'Instagram', color: '#e1306c', maxChars: 2200, maxMedia: 10, supportsLinks: false },
};

export const PLATFORMS = Object.keys(PLATFORM_RULES);
