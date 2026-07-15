import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { Link } from 'react-router-dom';
import { getCalendarPosts, reschedulePost } from '../../api/posts';
import { PLATFORM_RULES } from '../../utils/platformRules';

export default function CalendarView() {
  const [cursor, setCursor] = useState(new Date());
  const [dragPostId, setDragPostId] = useState(null);
  const queryClient = useQueryClient();

  const rangeStart = startOfWeek(startOfMonth(cursor));
  const rangeEnd = endOfWeek(endOfMonth(cursor));
  const days = useMemo(
    () => eachDayOfInterval({ start: rangeStart, end: rangeEnd }),
    [rangeStart, rangeEnd]
  );

  const { data, isLoading } = useQuery({
    queryKey: ['calendar-posts', rangeStart.toISOString(), rangeEnd.toISOString()],
    queryFn: () =>
      getCalendarPosts({ from: rangeStart.toISOString(), to: rangeEnd.toISOString() }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: reschedulePost,
    onSuccess: () => {
      toast.success('Post rescheduled');
      queryClient.invalidateQueries({ queryKey: ['calendar-posts'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Reschedule failed'),
  });

  const postsByDay = useMemo(() => {
    const map = new Map();
    (data?.posts || []).forEach((p) => {
      if (!p.scheduledDate) return;
      const key = format(new Date(p.scheduledDate), 'yyyy-MM-dd');
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    return map;
  }, [data]);

  function handleDrop(day) {
    if (!dragPostId) return;
    // Preserve the original time-of-day, just move the date.
    const existing = (data?.posts || []).find((p) => p._id === dragPostId);
    const time = existing ? new Date(existing.scheduledDate) : new Date();
    const newDate = new Date(day);
    newDate.setHours(time.getHours(), time.getMinutes(), 0, 0);
    rescheduleMutation.mutate({ id: dragPostId, scheduledDate: newDate.toISOString() });
    setDragPostId(null);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
        <div className="flex items-center gap-2">
          <button className="btn-secondary" onClick={() => setCursor((c) => subMonths(c, 1))}>
            ← Prev
          </button>
          <span className="w-36 text-center font-medium text-gray-700">
            {format(cursor, 'MMMM yyyy')}
          </span>
          <button className="btn-secondary" onClick={() => setCursor((c) => addMonths(c, 1))}>
            Next →
          </button>
          <Link to="/composer" className="btn-primary">
            + New post
          </Link>
        </div>
      </div>

      {isLoading && <p className="text-sm text-gray-400">Loading calendar…</p>}

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="bg-gray-50 p-2 text-center text-xs font-semibold text-gray-500">
            {d}
          </div>
        ))}

        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const dayPosts = postsByDay.get(key) || [];
          const inMonth = isSameMonth(day, cursor);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(day)}
              className={`min-h-[110px] bg-white p-1.5 ${inMonth ? '' : 'bg-gray-50 text-gray-300'}`}
            >
              <div
                className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  isToday ? 'bg-forge-600 text-white' : 'text-gray-500'
                }`}
              >
                {format(day, 'd')}
              </div>
              <div className="space-y-1">
                {dayPosts.map((p) => (
                  <div
                    key={p._id}
                    draggable
                    onDragStart={() => setDragPostId(p._id)}
                    className="cursor-grab rounded-md border border-gray-200 bg-gray-50 px-1.5 py-1 text-[11px] leading-tight shadow-sm active:cursor-grabbing"
                    title="Drag to reschedule"
                  >
                    <div className="flex items-center gap-1">
                      {p.variants?.slice(0, 3).map((v) => (
                        <span
                          key={v.platform}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: PLATFORM_RULES[v.platform]?.color }}
                        />
                      ))}
                      <span className="truncate font-medium text-gray-700">
                        {p.title || 'Untitled'}
                      </span>
                    </div>
                    <span className="text-gray-400">
                      {format(new Date(p.scheduledDate), 'HH:mm')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-gray-400">
        Drag a post card onto a new day to reschedule it. Time-of-day is preserved.
      </p>
    </div>
  );
}
