import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  ExternalLink,
  Link2,
  LogIn,
  Save,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import MarkdownRenderer from './MarkdownRenderer';

const TYPE_META = {
  note: { label: 'Note', icon: BookOpen, badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' },
  problem: { label: 'Problem', icon: Code2, badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  resource: { label: 'Resource', icon: Link2, badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
};

function safeUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

export default function StudyHub({ user, isAdmin, onOpenAdmin, onRequireAuth }) {
  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const queries = [
        supabase
          .from('modules')
          .select('*')
          .eq('status', 'published')
          .order('order_index', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('lessons')
          .select('*')
          .eq('status', 'published')
          .order('order_index', { ascending: true })
          .order('created_at', { ascending: true }),
      ];

      if (user) {
        queries.push(supabase.from('student_progress').select('*').eq('user_id', user.id));
      }

      const [modRes, lesRes, progRes] = await Promise.all(queries);

      if (modRes.error) throw modRes.error;
      if (lesRes.error) throw lesRes.error;
      if (progRes?.error) throw progRes.error;

      const pubMods = modRes.data || [];
      const pubModIds = new Set(pubMods.map((m) => m.id));
      const pubLessons = (lesRes.data || []).filter((l) => pubModIds.has(l.module_id));

      const pMap = {};
      (progRes?.data || []).forEach((row) => {
        pMap[row.lesson_id] = row;
      });

      setModules(pubMods);
      setLessons(pubLessons);
      setProgressMap(pMap);

      if (pubLessons.length > 0 && !pubLessons.some((l) => l.id === selectedLessonId)) {
        setSelectedLessonId(pubLessons[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load curriculum.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const selectedLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || null,
    [lessons, selectedLessonId]
  );

  useEffect(() => {
    if (selectedLesson) {
      setNoteDraft(progressMap[selectedLesson.id]?.personal_note || '');
      setSavedToast(false);
    }
  }, [selectedLessonId, user?.id]);

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons.filter((l) => {
      if (typeFilter === 'incomplete' && progressMap[l.id]?.completed) return false;
      if (typeFilter !== 'all' && typeFilter !== 'incomplete' && l.item_type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.content_md.toLowerCase().includes(q) ||
        l.difficulty.toLowerCase().includes(q)
      );
    });
  }, [lessons, search, typeFilter, progressMap]);

  const completedCount = useMemo(
    () => lessons.filter((l) => progressMap[l.id]?.completed).length,
    [lessons, progressMap]
  );

  const percent = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  const toggleCompleted = async (lesson) => {
    if (!user) {
      onRequireAuth('Sign in or create a free student account to mark lessons completed and save your progress.');
      return;
    }

    const existing = progressMap[lesson.id];
    const nextCompleted = !existing?.completed;
    const nowIso = new Date().toISOString();
    const payload = {
      user_id: user.id,
      lesson_id: lesson.id,
      completed: nextCompleted,
      completed_at: nextCompleted ? nowIso : null,
      personal_note: existing?.personal_note || '',
      updated_at: nowIso,
    };

    setProgressMap((prev) => ({ ...prev, [lesson.id]: payload }));
    const { error: upsertErr } = await supabase
      .from('student_progress')
      .upsert(payload, { onConflict: 'user_id,lesson_id' });

    if (upsertErr) {
      setError(upsertErr.message);
      loadData();
    }
  };

  const savePersonalNote = async () => {
    if (!user) {
      onRequireAuth('Sign in to save personal takeaways and mistake logs to your student account.');
      return;
    }
    if (!selectedLesson) return;

    setSavingNote(true);
    setSavedToast(false);
    const existing = progressMap[selectedLesson.id];
    const nowIso = new Date().toISOString();
    const payload = {
      user_id: user.id,
      lesson_id: selectedLesson.id,
      completed: Boolean(existing?.completed),
      completed_at: existing?.completed_at || null,
      personal_note: noteDraft,
      updated_at: nowIso,
    };

    const { error: upsertErr } = await supabase
      .from('student_progress')
      .upsert(payload, { onConflict: 'user_id,lesson_id' });

    setSavingNote(false);
    if (upsertErr) {
      setError(upsertErr.message);
    } else {
      setProgressMap((prev) => ({ ...prev, [selectedLesson.id]: payload }));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1800);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading approved curriculum...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 text-sm text-rose-700 dark:text-rose-300">
        {error}
      </div>
    );
  }

  if (modules.length === 0 || lessons.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold">No Approved Modules Yet</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Every topic, resource, and practice problem on this platform is carefully curated and published only after the instructor learns and approves it. Check back soon!
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span>Open Admin Content Studio</span>
            </button>
          )}
          {!user && (
            <button
              type="button"
              onClick={() => onRequireAuth('Sign in to your account to track progress or access the Admin Studio.')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const selMeta = selectedLesson ? TYPE_META[selectedLesson.item_type] || TYPE_META.note : null;
  const selDone = selectedLesson ? Boolean(progressMap[selectedLesson.id]?.completed) : false;
  const externalHref = selectedLesson ? safeUrl(selectedLesson.external_url) : '';

  return (
    <div className="space-y-5">
      {/* Top Banner: Logged-in Progress OR Guest Invite */}
      {user ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-bold text-base sm:text-lg">Your Study Progress</h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Completed <strong className="text-slate-900 dark:text-white">{completedCount}</strong> of{' '}
              <strong className="text-slate-900 dark:text-white">{lessons.length}</strong> approved items across{' '}
              {modules.length} module{modules.length === 1 ? '' : 's'}.
            </p>
          </div>
          <div className="sm:w-64 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-500 dark:text-slate-400">Overall Completion</span>
              <span className="text-indigo-600 dark:text-indigo-400">{percent}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-bold text-sm sm:text-base text-indigo-950 dark:text-indigo-100">
              Browse all {lessons.length} approved lessons freely
            </h2>
            <p className="text-xs sm:text-sm text-indigo-800/80 dark:text-indigo-300/90">
              Sign in whenever you want to save your completed problems, personal notes, and daily/weekly targets.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onRequireAuth('Sign in or create a student account to save your study progress.')
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Save Progress</span>
          </button>
        </div>
      )}

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Modules & Lessons */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, problems..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                ['all', 'All'],
                ['note', 'Notes'],
                ['problem', 'Problems'],
                ['resource', 'Resources'],
                ...(user ? [['incomplete', 'Todo']] : []),
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTypeFilter(key)}
                  className={`px-2.5 py-1 rounded-full font-medium cursor-pointer transition-colors ${
                    typeFilter === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[70vh] overflow-y-auto">
            {modules.map((mod) => {
              const modLessons = filteredLessons.filter((l) => l.module_id === mod.id);
              if (modLessons.length === 0) return null;
              const modAll = lessons.filter((l) => l.module_id === mod.id);
              const modDone = modAll.filter((l) => progressMap[l.id]?.completed).length;

              return (
                <div key={mod.id} className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 px-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {mod.title}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-400">
                      {user ? `${modDone}/${modAll.length}` : `${modAll.length} items`}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {modLessons.map((lesson) => {
                      const done = Boolean(progressMap[lesson.id]?.completed);
                      const meta = TYPE_META[lesson.item_type] || TYPE_META.note;
                      const active = lesson.id === selectedLessonId;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setSelectedLessonId(lesson.id)}
                          className={`w-full text-left p-2.5 rounded-xl flex items-start gap-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-medium leading-snug truncate">
                              {lesson.title}
                            </div>
                            <div className="mt-1 flex items-center gap-1.5">
                              <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${meta.badge}`}>
                                {meta.label}
                              </span>
                              {lesson.difficulty && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                  {lesson.difficulty}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {filteredLessons.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No matching items found.
              </div>
            )}
          </div>
        </aside>

        {/* Right Detail Panel */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-6">
          {selectedLesson ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${selMeta.badge}`}>
                      {selMeta.label}
                    </span>
                    {selectedLesson.difficulty && (
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                        {selectedLesson.difficulty}
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold">{selectedLesson.title}</h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {externalHref && (
                    <a
                      href={externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <span>Open Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleCompleted(selectedLesson)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      selDone
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {selDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    <span>
                      {user ? (selDone ? 'Completed' : 'Mark Completed') : 'Sign In to Mark Done'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Rendered Markdown Content */}
              <MarkdownRenderer content={selectedLesson.content_md} />

              {/* Student Personal Takeaway Note */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    My Personal Takeaway / Mistake Log
                  </label>
                  {savedToast && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      Saved to your account!
                    </span>
                  )}
                </div>
                {user ? (
                  <>
                    <textarea
                      rows={3}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write what you learned or any edge-case bug you fixed so you remember it in contests..."
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={savingNote}
                        onClick={savePersonalNote}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingNote ? 'Saving...' : 'Save Note'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span>Want to save your own takeaway notes and track solved problems?</span>
                    <button
                      type="button"
                      onClick={() =>
                        onRequireAuth('Sign in to save personal notes on every lesson and problem.')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Select a lesson from the sidebar to begin studying.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
