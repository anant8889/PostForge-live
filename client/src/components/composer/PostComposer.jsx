import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import PlatformVariantEditor from './PlatformVariantEditor';
import { PLATFORMS, PLATFORM_RULES } from '../../utils/platformRules';
import useDebouncedCallback from '../../hooks/useDebouncedCallback';
import {
  autosavePost,
  createPost,
  getPost,
  publishPost,
  updatePost,
} from '../../api/posts';

function blankVariant(platform) {
  return { platform, content: '', hashtags: [], mediaIds: [], linkUrl: '' };
}

export default function PostComposer() {
  const { id } = useParams(); // undefined => creating a new post
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [postId, setPostId] = useState(id || null);
  const [title, setTitle] = useState('');
  const [baseContent, setBaseContent] = useState('');
  const [activePlatforms, setActivePlatforms] = useState(['twitter', 'linkedin']);
  const [variants, setVariants] = useState([blankVariant('twitter'), blankVariant('linkedin')]);
  const [scheduledDate, setScheduledDate] = useState('');
  const [savedAt, setSavedAt] = useState(null);

  const { data } = useQuery({
    queryKey: ['post', id],
    queryFn: () => getPost(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (data?.post) {
      const p = data.post;
      setTitle(p.title || '');
      setBaseContent(p.baseContent || '');
      setVariants(p.variants);
      setActivePlatforms(p.variants.map((v) => v.platform));
      setScheduledDate(p.scheduledDate ? p.scheduledDate.slice(0, 16) : '');
    }
  }, [data]);

  const createMutation = useMutation({
    mutationFn: createPost,
    onSuccess: (res) => {
      setPostId(res.post._id);
      navigate(`/composer/${res.post._id}`, { replace: true });
    },
  });

  const autosaveMutation = useMutation({
    mutationFn: autosavePost,
    onSuccess: (res) => setSavedAt(res.savedAt),
  });

  const updateMutation = useMutation({
    mutationFn: updatePost,
    onSuccess: () => {
      toast.success('Post updated');
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: publishPost,
    onSuccess: () => {
      toast.success('Published (mocked)');
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      navigate('/dashboard');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Publish failed'),
  });

  // --- Autosave: debounce 1.2s after the last keystroke, draft-only ---
  const debouncedAutosave = useDebouncedCallback((payload) => {
    if (!postId) return;
    autosaveMutation.mutate({ id: postId, ...payload });
  }, 1200);

  useEffect(() => {
    if (postId) {
      debouncedAutosave({ title, baseContent, variants });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, baseContent, variants]);

  function toggleplatform(platform) {
    setActivePlatforms((prev) => {
      const isOn = prev.includes(platform);
      const next = isOn ? prev.filter((p) => p !== platform) : [...prev, platform];
      setVariants((vs) =>
        isOn
          ? vs.filter((v) => v.platform !== platform)
          : [...vs, blankVariant(platform)]
      );
      return next;
    });
  }

  function applyBaseToAll() {
    setVariants((vs) =>
      vs.map((v) => ({
        ...v,
        content: baseContent.slice(0, PLATFORM_RULES[v.platform].maxChars),
      }))
    );
  }

  function updateVariant(updated) {
    setVariants((vs) => vs.map((v) => (v.platform === updated.platform ? updated : v)));
  }

  const hasBlockingErrors = useMemo(
    () =>
      variants.some(
        (v) => !v.content.trim() || v.content.length > PLATFORM_RULES[v.platform].maxChars
      ),
    [variants]
  );

  async function handleSaveDraft() {
    const payload = { title, baseContent, variants, status: 'draft' };
    if (!postId) {
      const res = await createMutation.mutateAsync(payload);
      setPostId(res.post._id);
    } else {
      await updateMutation.mutateAsync({ id: postId, ...payload });
    }
    toast.success('Draft saved');
  }

  async function handleSchedule() {
    if (!scheduledDate) return toast.error('Pick a date/time first');
    const payload = { title, baseContent, variants, status: 'scheduled', scheduledDate };
    if (!postId) {
      await createMutation.mutateAsync(payload);
    } else {
      await updateMutation.mutateAsync({ id: postId, ...payload });
    }
    toast.success('Post scheduled');
    navigate('/dashboard');
  }

  async function handlePublishNow() {
    if (hasBlockingErrors) return toast.error('Fix variant errors before publishing');
    let currentId = postId;
    if (!currentId) {
      const res = await createMutation.mutateAsync({ title, baseContent, variants, status: 'draft' });
      currentId = res.post._id;
    } else {
      await updateMutation.mutateAsync({ id: currentId, title, baseContent, variants });
    }
    publishMutation.mutate(currentId);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Compose Post</h1>
        {savedAt && (
          <span className="text-xs text-gray-400">
            Autosaved {new Date(savedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="card space-y-4">
        <input
          className="input text-lg font-medium"
          placeholder="Internal title (not published)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <textarea
          className="input min-h-[100px]"
          placeholder="Write your master draft here, then tailor per platform below..."
          value={baseContent}
          onChange={(e) => setBaseContent(e.target.value)}
        />

        <div className="flex flex-wrap items-center gap-2">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => toggleplatform(p)}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                activePlatforms.includes(p)
                  ? 'border-forge-600 bg-forge-50 text-forge-700'
                  : 'border-gray-300 text-gray-500 hover:bg-gray-50'
              }`}
            >
              {PLATFORM_RULES[p].label}
            </button>
          ))}
          <button type="button" onClick={applyBaseToAll} className="btn-secondary ml-auto text-xs">
            Copy master draft to all variants
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {variants.map((v) => (
          <PlatformVariantEditor key={v.platform} variant={v} onChange={updateVariant} />
        ))}
      </div>

      <div className="card flex flex-wrap items-center gap-3">
        <input
          type="datetime-local"
          className="input w-auto"
          value={scheduledDate}
          onChange={(e) => setScheduledDate(e.target.value)}
        />
        <button className="btn-secondary" onClick={handleSchedule} disabled={hasBlockingErrors}>
          Schedule
        </button>
        <button className="btn-secondary" onClick={handleSaveDraft}>
          Save draft
        </button>
        <button
          className="btn-primary ml-auto"
          onClick={handlePublishNow}
          disabled={hasBlockingErrors || publishMutation.isPending}
        >
          {publishMutation.isPending ? 'Publishing…' : 'Publish now'}
        </button>
      </div>
    </div>
  );
}
