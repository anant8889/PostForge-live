import { PLATFORM_RULES } from '../../utils/platformRules';

export default function PlatformVariantEditor({ variant, onChange }) {
  const rules = PLATFORM_RULES[variant.platform];
  const length = variant.content?.length || 0;
  const overLimit = length > rules.maxChars;
  const nearLimit = !overLimit && length > rules.maxChars * 0.9;

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: rules.color }}
            aria-hidden
          />
          <h3 className="font-semibold text-gray-800">{rules.label}</h3>
        </div>
        <span
          className={`text-xs font-medium ${
            overLimit ? 'text-red-600' : nearLimit ? 'text-amber-600' : 'text-gray-400'
          }`}
        >
          {length} / {rules.maxChars}
        </span>
      </div>

      <textarea
        className={`input min-h-[120px] resize-y ${overLimit ? 'border-red-400 focus:ring-red-400' : ''}`}
        value={variant.content}
        placeholder={`Write your ${rules.label} version...`}
        onChange={(e) => onChange({ ...variant, content: e.target.value })}
      />

      {!rules.supportsLinks && (
        <p className="text-xs text-gray-400">
          Note: links in {rules.label} captions aren&apos;t clickable — consider &quot;link in
          bio&quot; instead.
        </p>
      )}

      {overLimit && (
        <p className="text-xs font-medium text-red-600">
          {length - rules.maxChars} characters over the limit for {rules.label}.
        </p>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-500">
          Hashtags (comma separated)
        </label>
        <input
          className="input"
          value={(variant.hashtags || []).join(', ')}
          onChange={(e) =>
            onChange({
              ...variant,
              hashtags: e.target.value
                .split(',')
                .map((h) => h.trim())
                .filter(Boolean),
            })
          }
        />
      </div>
    </div>
  );
}
