import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  FolderPlus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import MarkdownRenderer from './MarkdownRenderer';

const EMPTY_MODULE = { id: null, title: '', description: '', order_index: 0 };
const EMPTY_LESSON = {
  id: null,
  module_id: '',
  title: '',
  item_type: 'note',
  difficulty: '',
  external_url: '',
  order_index: 0,
  content_md: '',
};

export default function AdminDashboard() {
  const [tab, setTab] = useState('students'); // 'students' | 'studio'
  const [profiles, setProfiles] = useState([]);
  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState([]);
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Student inspector state
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  // Content Studio state
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [moduleForm, setModuleForm] = useState(EMPTY_MODULE);
  const [showModuleForm, setShowModuleForm] = useState(false);

  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [previewMd, setPreviewMd] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, mRes, lRes, progRes, tRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase
          .from('modules')
          .select('*')
          .order('order_index', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('lessons')
          .select('*')
          .order('order_index', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase.from('student_progress').select('*'),
        supabase.from('student_targets').select('*').order('target_date', { ascending: false }),
      ]);

      if (pRes.error) throw pRes.error;
      if (mRes.error) throw mRes.error;
      if (lRes.error) throw lRes.error;
      if (progRes.error) throw progRes.error;
      if (tRes.error) throw tRes.error;

      setProfiles(pRes.data || []);
      setModules(mRes.data || []);
      setLessons(lRes.data || []);
      setProgress(progRes.data || []);
      setTargets(tRes.data || []);

      if ((mRes.data || []).length > 0 && !selectedModuleId) {
        setSelectedModuleId(mRes.data[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const publishedModuleIds = useMemo(
    () => new Set(modules.filter((m) => m.status === 'published').map((m) => m.id)),
    [modules]
  );

  const publishedLessons = useMemo(
    () => lessons.filter((l) => l.status === 'published' && publishedModuleIds.has(l.module_id)),
    [lessons, publishedModuleIds]
  );

  const studentStats = useMemo(() => {
    const pubLessonIds = new Set(publishedLessons.map((l) => l.id));
    return profiles.map((p) => {
      const userProg = progress.filter((r) => r.user_id === p.id && pubLessonIds.has(r.lesson_id));
      const doneLessons = userProg.filter((r) => r.completed);
      const userTargets = targets.filter((t) => t.user_id === p.id);
      const doneTargets = userTargets.filter((t) => t.completed);

      const timestamps = [
        ...userProg.map((r) => r.updated_at).filter(Boolean),
        ...userTargets.map((t) => t.completed_at || t.created_at).filter(Boolean),
      ].sort();
      const lastActive = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null;
      const pct =
        publishedLessons.length > 0
          ? Math.round((doneLessons.length / publishedLessons.length) * 100)
          : 0;

      return {
        ...p,
        doneLessonsCount: doneLessons.length,
        totalPublished: publishedLessons.length,
        pct,
        doneTargetsCount: doneTargets.length,
        totalTargetsCount: userTargets.length,
        lastActive,
        userProg,
        userTargets,
      };
    });
  }, [profiles, progress, targets, publishedLessons]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return studentStats;
    return studentStats.filter(
      (s) => s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  }, [studentStats, studentQuery]);

  const selectedStudent = useMemo(
    () => studentStats.find((s) => s.id === selectedStudentId) || null,
    [studentStats, selectedStudentId]
  );

  const avgPct = useMemo(() => {
    const onlyStudents = studentStats.filter((s) => s.role === 'student');
    if (onlyStudents.length === 0) return 0;
    return Math.round(onlyStudents.reduce((acc, s) => acc + s.pct, 0) / onlyStudents.length);
  }, [studentStats]);

  // --- Module CRUD (Strict Draft Default) ---
  const saveModule = async (e) => {
    e.preventDefault();
    if (!moduleForm.title.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: moduleForm.title.trim(),
        description: moduleForm.description.trim(),
        order_index: Number(moduleForm.order_index) || 0,
        updated_at: new Date().toISOString(),
      };
      if (moduleForm.id) {
        const { error: err } = await supabase.from('modules').update(payload).eq('id', moduleForm.id);
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase
          .from('modules')
          .insert({ ...payload, status: 'draft' })
          .select()
          .single();
        if (err) throw err;
        if (data) setSelectedModuleId(data.id);
      }
      setModuleForm(EMPTY_MODULE);
      setShowModuleForm(false);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleModulePublish = async (mod) => {
    const nextStatus = mod.status === 'published' ? 'draft' : 'published';
    const { error: err } = await supabase
      .from('modules')
      .update({
        status: nextStatus,
        approved_at: nextStatus === 'published' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', mod.id);
    if (err) setError(err.message);
    else await loadAll();
  };

  const deleteModule = async (mod) => {
    if (!window.confirm(`Delete module "${mod.title}" and all lessons inside it?`)) return;
    const { error: err } = await supabase.from('modules').delete().eq('id', mod.id);
    if (err) setError(err.message);
    else {
      if (selectedModuleId === mod.id) setSelectedModuleId(null);
      await loadAll();
    }
  };

  // --- Lesson CRUD (Strict Draft Default) ---
  const openNewLesson = (moduleId) => {
    const count = lessons.filter((l) => l.module_id === moduleId).length;
    setLessonForm({ ...EMPTY_LESSON, module_id: moduleId, order_index: count + 1 });
    setPreviewMd(false);
    setShowLessonForm(true);
  };

  const openEditLesson = (lesson) => {
    setLessonForm({
      id: lesson.id,
      module_id: lesson.module_id,
      title: lesson.title,
      item_type: lesson.item_type,
      difficulty: lesson.difficulty || '',
      external_url: lesson.external_url || '',
      order_index: lesson.order_index || 0,
      content_md: lesson.content_md || '',
    });
    setPreviewMd(false);
    setShowLessonForm(true);
  };

  const saveLesson = async (e) => {
    e.preventDefault();
    if (!lessonForm.title.trim() || !lessonForm.module_id) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        module_id: lessonForm.module_id,
        title: lessonForm.title.trim(),
        item_type: lessonForm.item_type,
        difficulty: lessonForm.difficulty.trim(),
        external_url: lessonForm.external_url.trim(),
        order_index: Number(lessonForm.order_index) || 0,
        content_md: lessonForm.content_md,
        updated_at: new Date().toISOString(),
      };
      if (lessonForm.id) {
        const { error: err } = await supabase.from('lessons').update(payload).eq('id', lessonForm.id);
        if (err) throw err;
      } else {
        // Always starts as draft until explicitly approved!
        const { error: err } = await supabase
          .from('lessons')
          .insert({ ...payload, status: 'draft' });
        if (err) throw err;
      }
      setShowLessonForm(false);
      setLessonForm(EMPTY_LESSON);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleLessonPublish = async (lesson) => {
    const nextStatus = lesson.status === 'published' ? 'draft' : 'published';
    const { error: err } = await supabase
      .from('lessons')
      .update({
        status: nextStatus,
        approved_at: nextStatus === 'published' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lesson.id);
    if (err) setError(err.message);
    else await loadAll();
  };

  const deleteLesson = async (lesson) => {
    if (!window.confirm(`Delete "${lesson.title}"?`)) return;
    const { error: err } = await supabase.from('lessons').delete().eq('id', lesson.id);
    if (err) setError(err.message);
    else await loadAll();
  };

  const selectedModule = modules.find((m) => m.id === selectedModuleId) || null;
  const moduleLessons = lessons.filter((l) => l.module_id === selectedModuleId);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading Admin Dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Admin Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`px-4 py-2 rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors ${
              tab === 'students'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Student Progress ({profiles.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('studio')}
            className={`px-4 py-2 rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors ${
              tab === 'studio'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Content Studio &amp; Approval ({lessons.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* ===================== TAB 1: STUDENT PROGRESS ===================== */}
      {tab === 'students' && (
        <div className="space-y-5">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Registered Users</div>
              <div className="mt-1 text-2xl font-bold">{profiles.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Approved &amp; Published</div>
              <div className="mt-1 text-2xl font-bold">{publishedLessons.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg Student Progress</div>
              <div className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {avgPct}%
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Completions</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {progress.filter((p) => p.completed).length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Student Table */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="p-3.5 border-b border-slate-200 dark:border-slate-800">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Filter students by name or email..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Student</th>
                      <th className="py-2.5 px-3">Curriculum</th>
                      <th className="py-2.5 px-3">Targets</th>
                      <th className="py-2.5 px-3">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredStudents.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedStudentId(s.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedStudentId === s.id
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold flex items-center gap-1.5">
                            <span>{s.full_name || 'Unnamed'}</span>
                            {s.role === 'admin' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold uppercase">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{s.email}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-mono text-xs">
                            {s.doneLessonsCount} / {s.totalPublished} ({s.pct}%)
                          </div>
                          <div className="mt-1 w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-indigo-600"
                              style={{ width: `${s.pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs whitespace-nowrap">
                          {s.doneTargetsCount} / {s.totalTargetsCount}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {s.lastActive ? new Date(s.lastActive).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected Student Detailed Breakdown */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              {selectedStudent ? (
                <>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="font-bold text-base">{selectedStudent.full_name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {selectedStudent.email} · Joined{' '}
                        {new Date(selectedStudent.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(null)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Lesson breakdown */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Approved Curriculum ({selectedStudent.doneLessonsCount}/
                      {selectedStudent.totalPublished})
                    </h4>
                    {publishedLessons.length === 0 ? (
                      <p className="text-xs text-slate-500">No published items yet.</p>
                    ) : (
                      <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {publishedLessons.map((les) => {
                          const prog = selectedStudent.userProg.find((r) => r.lesson_id === les.id);
                          const done = Boolean(prog?.completed);
                          return (
                            <li
                              key={les.id}
                              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-2 font-medium">
                                  {done ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                  ) : (
                                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                                  )}
                                  <span>{les.title}</span>
                                </span>
                                {done && prog.completed_at && (
                                  <span className="text-[11px] font-mono text-slate-400">
                                    {new Date(prog.completed_at).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              {prog?.personal_note && (
                                <p className="pl-6 text-slate-500 dark:text-slate-400 italic">
                                  &ldquo;{prog.personal_note}&rdquo;
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Student targets breakdown */}
                  <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Student&apos;s Daily &amp; Weekly Targets ({selectedStudent.doneTargetsCount}/
                      {selectedStudent.totalTargetsCount})
                    </h4>
                    {selectedStudent.userTargets.length === 0 ? (
                      <p className="text-xs text-slate-500">No targets created yet.</p>
                    ) : (
                      <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {selectedStudent.userTargets.map((t) => (
                          <li
                            key={t.id}
                            className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between gap-2"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {t.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate">{t.title}</span>
                            </span>
                            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 shrink-0">
                              {t.cadence}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  Click any student row on the left to inspect every lesson, problem, and daily/weekly target they have finished.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: CONTENT STUDIO & APPROVAL ===================== */}
      {tab === 'studio' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>Strict Approval Gate:</strong> Every module and lesson you create starts as a{' '}
              <span className="font-mono font-semibold">Draft</span> (hidden from students). Only click{' '}
              <strong>Approve &amp; Publish</strong> after you have learned and verified it yourself.
            </div>
            <button
              type="button"
              onClick={() => {
                setModuleForm({ ...EMPTY_MODULE, order_index: modules.length + 1 });
                setShowModuleForm(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              <span>New Module (Draft)</span>
            </button>
          </div>

          {/* Module Creation / Edit Modal Inline Card */}
          {showModuleForm && (
            <form
              onSubmit={saveModule}
              className="rounded-2xl border-2 border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">
                  {moduleForm.id ? 'Edit Module' : 'Create New Draft Module'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowModuleForm(false)}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="text"
                  required
                  value={moduleForm.title}
                  onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                  placeholder="Module title (e.g., Week 1: C++ STL)"
                  className="sm:col-span-6 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
                <input
                  type="text"
                  value={moduleForm.description}
                  onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                  placeholder="Short description (optional)"
                  className="sm:col-span-4 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
                <input
                  type="number"
                  value={moduleForm.order_index}
                  onChange={(e) => setModuleForm({ ...moduleForm, order_index: e.target.value })}
                  placeholder="Order"
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModuleForm(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : moduleForm.id ? 'Update Module' : 'Save as Draft'}
                </button>
              </div>
            </form>
          )}

          {/* Modules + Lessons Studio Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Modules Column */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-xs uppercase tracking-wider text-slate-500">
                Modules ({modules.length})
              </div>
              {modules.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No modules yet. Click <strong>New Module (Draft)</strong> when you&apos;ve learned your first topic.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {modules.map((mod) => {
                    const isSelected = mod.id === selectedModuleId;
                    const count = lessons.filter((l) => l.module_id === mod.id).length;
                    return (
                      <div
                        key={mod.id}
                        onClick={() => setSelectedModuleId(mod.id)}
                        className={`p-3.5 cursor-pointer space-y-2 transition-colors ${
                          isSelected
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm">{mod.title}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {count} item{count === 1 ? '' : 's'}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                              mod.status === 'published'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {mod.status === 'published' ? 'Approved' : 'Draft'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleModulePublish(mod);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {mod.status === 'published' ? (
                              <>
                                <EyeOff className="w-3 h-3" /> Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3 text-emerald-600" /> Approve &amp; Publish
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModuleForm({
                                id: mod.id,
                                title: mod.title,
                                description: mod.description || '',
                                order_index: mod.order_index || 0,
                              });
                              setShowModuleForm(true);
                            }}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            aria-label="Edit module"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteModule(mod);
                            }}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            aria-label="Delete module"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Lessons Column */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              {selectedModule ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="font-bold text-base">{selectedModule.title}</h3>
                      {selectedModule.status === 'draft' && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                          This module is still a Draft — students cannot see lessons inside until you approve &amp; publish the module too.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewLesson(selectedModule.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4" />
                      <span>Add Note / Problem / Resource</span>
                    </button>
                  </div>

                  {/* Lesson Editor Form */}
                  {showLessonForm && (
                    <form
                      onSubmit={saveLesson}
                      className="p-4 rounded-xl border-2 border-indigo-300 dark:border-indigo-800 bg-slate-50 dark:bg-slate-950 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-sm">
                          {lessonForm.id ? 'Edit Item' : 'New Draft Item'}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowLessonForm(false)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <input
                          type="text"
                          required
                          value={lessonForm.title}
                          onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                          placeholder="Title (e.g., std::vector & std::sort)"
                          className="sm:col-span-6 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                        <select
                          value={lessonForm.item_type}
                          onChange={(e) =>
                            setLessonForm({ ...lessonForm, item_type: e.target.value })
                          }
                          className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        >
                          <option value="note">Note</option>
                          <option value="problem">Problem</option>
                          <option value="resource">Resource</option>
                        </select>
                        <input
                          type="text"
                          value={lessonForm.difficulty}
                          onChange={(e) =>
                            setLessonForm({ ...lessonForm, difficulty: e.target.value })
                          }
                          placeholder="Tag (e.g. CF 1000)"
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                        <input
                          type="number"
                          value={lessonForm.order_index}
                          onChange={(e) =>
                            setLessonForm({ ...lessonForm, order_index: e.target.value })
                          }
                          placeholder="Order"
                          className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                      </div>

                      <input
                        type="url"
                        value={lessonForm.external_url}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, external_url: e.target.value })
                        }
                        placeholder="Optional link (https://codeforces.com/... or USACO / YouTube URL)"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-600 dark:text-slate-400">
                            Markdown Notes &amp; C++ Code Blocks
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewMd(!previewMd)}
                            className="text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer"
                          >
                            {previewMd ? 'Back to Editor' : 'Preview Markdown'}
                          </button>
                        </div>
                        {previewMd ? (
                          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-40">
                            <MarkdownRenderer content={lessonForm.content_md} />
                          </div>
                        ) : (
                          <textarea
                            rows={8}
                            value={lessonForm.content_md}
                            onChange={(e) =>
                              setLessonForm({ ...lessonForm, content_md: e.target.value })
                            }
                            placeholder={'Write notes in Markdown...\n\n```cpp\nvector<int> a(n);\nsort(a.begin(), a.end());\n```'}
                            className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs sm:text-sm"
                          />
                        )}
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowLessonForm(false)}
                          className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {saving ? 'Saving...' : lessonForm.id ? 'Save Changes' : 'Save as Draft'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Lessons List */}
                  {moduleLessons.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                      No notes, problems, or resources in this module yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {moduleLessons.map((les) => (
                        <div
                          key={les.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm">{les.title}</span>
                              <span className="text-[11px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                                {les.item_type}
                              </span>
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                                  les.status === 'published'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                }`}
                              >
                                {les.status === 'published' ? 'Approved' : 'Draft'}
                              </span>
                            </div>
                            {les.external_url && (
                              <div className="text-xs text-slate-500 truncate mt-0.5">
                                {les.external_url}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-xs shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleLessonPublish(les)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {les.status === 'published' ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" /> Move to Draft
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5 text-emerald-600" /> Approve &amp; Publish
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditLesson(les)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Edit item"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLesson(les)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                              aria-label="Delete item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  Create or select a module on the left to add draft notes, resources, and problems.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
