import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAnalyticsOverview, listPosts } from '../../api/posts';
import AnalyticsCharts from './AnalyticsCharts';
import { PLATFORM_RULES } from '../../utils/platformRules';

const STATUS_BADGE = {
  draft: 'bg-gray-100 text-gray-600',
  scheduled: 'bg-amber-100 text-amber-700',
  publishing: 'bg-sky-100 text-sky-700',
  published: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

export default function Dashboard() {
  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: getAnalyticsOverview,
  });

  const { data: recent, isLoading: loadingPosts } = useQuery({
    queryKey: ['posts', { limit: 8 }],
    queryFn: () => listPosts({ limit: 8 }),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/calendar" className="btn-secondary">
            Calendar view
          </Link>
          <Link to="/composer" className="btn-primary">
            + New post
          </Link>
        </div>
      </div>

      {loadingOverview ? (
        <div className="card animate-pulse text-sm text-gray-400">Loading analytics…</div>
      ) : (
        <AnalyticsCharts overview={overview} />
      )}

      <div className="card">
        <h3 className="mb-3 font-semibold text-gray-800">Recent posts</h3>
        {loadingPosts && <p className="text-sm text-gray-400">Loading…</p>}
        {!loadingPosts && recent?.posts?.length === 0 && (
          <p className="text-sm text-gray-400">No posts yet — create your first one.</p>
        )}
        <ul className="divide-y divide-gray-100">
          {recent?.posts?.map((p) => (
            <li key={p._id} className="flex items-center justify-between py-3">
              <div>
                <Link to={`/composer/${p._id}`} className="font-medium text-gray-800 hover:text-forge-600">
                  {p.title || '(untitled post)'}
                </Link>
                <div className="mt-1 flex gap-1">
                  {p.variants.map((v) => (
                    <span
                      key={v.platform}
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                      style={{ backgroundColor: PLATFORM_RULES[v.platform]?.color }}
                    >
                      {PLATFORM_RULES[v.platform]?.label}
                    </span>
                  ))}
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-medium ${STATUS_BADGE[p.status]}`}
              >
                {p.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
