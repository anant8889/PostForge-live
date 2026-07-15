import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { PLATFORM_RULES } from '../../utils/platformRules';

const STATUS_COLORS = {
  draft: '#9ca3af',
  scheduled: '#f59e0b',
  publishing: '#38bdf8',
  published: '#22c55e',
  failed: '#ef4444',
};

export default function AnalyticsCharts({ overview }) {
  if (!overview) return null;
  const { statusCounts, postsPerWeek, platformCounts, totals } = overview;

  const weekLabels = postsPerWeek.map((w) => ({
    label: `W${w.week}`,
    count: w.count,
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card lg:col-span-2">
        <h3 className="mb-3 font-semibold text-gray-800">Posts per week (last 12 weeks)</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={weekLabels}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h3 className="mb-3 font-semibold text-gray-800">By status</h3>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={statusCounts}
              dataKey="count"
              nameKey="status"
              innerRadius={45}
              outerRadius={75}
              paddingAngle={2}
            >
              {statusCounts.map((s) => (
                <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#a1a1aa'} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {statusCounts.map((s) => (
            <span key={s.status} className="flex items-center gap-1 text-gray-500">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[s.status] || '#a1a1aa' }}
              />
              {s.status} ({s.count})
            </span>
          ))}
        </div>
      </div>

      <div className="card lg:col-span-2">
        <h3 className="mb-3 font-semibold text-gray-800">By platform</h3>
        <div className="flex flex-wrap gap-4">
          {platformCounts.map((p) => (
            <div key={p.platform} className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: PLATFORM_RULES[p.platform]?.color || '#999' }}
              />
              <span className="text-sm text-gray-700">
                {PLATFORM_RULES[p.platform]?.label || p.platform}
              </span>
              <span className="text-sm font-semibold text-gray-900">{p.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card space-y-2">
        <h3 className="font-semibold text-gray-800">Totals</h3>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">Total posts</dt>
            <dd className="font-semibold">{totals.totalPosts}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Scheduled</dt>
            <dd className="font-semibold">{totals.totalScheduled}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Published</dt>
            <dd className="font-semibold">{totals.totalPublished}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">Avg. variants / post</dt>
            <dd className="font-semibold">{totals.avgVariantsPerPost?.toFixed(1) ?? '0.0'}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
