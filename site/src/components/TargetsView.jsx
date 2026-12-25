import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Plus, Target, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function TargetsView({ user }) {
  const [targets, setTargets] = useState([]);
  const [title, setTitle] = useState('');
  const [cadence, setCadence] = useState('daily');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadTargets = async () => {
    setLoading(true);
    const { data, error: fetchErr } = await supabase
      .from('student_targets')
      .select('*')
      .eq('user_id', user.id)
      .order('completed', { ascending: true })
      .order('target_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (fetchErr) setError(fetchErr.message);
    else setTargets(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadTargets();
  }, [user.id]);

  const addTarget = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    setError('');

    const { data, error: insertErr } = await supabase
      .from('student_targets')
      .insert({
        user_id: user.id,
        title: title.trim(),
        cadence,
        target_date: targetDate,
      })
      .select()
      .single();

    setSubmitting(false);
    if (insertErr) {
      setError(insertErr.message);
    } else if (data) {
      setTargets((prev) => [data, ...prev]);
      setTitle('');
    }
  };

  const toggleTarget = async (target) => {
    const nextDone = !target.completed;
    const completedAt = nextDone ? new Date().toISOString() : null;
    setTargets((prev) =>
      prev.map((t) =>
        t.id === target.id ? { ...t, completed: nextDone, completed_at: completedAt } : t
      )
    );
    const { error: updateErr } = await supabase
      .from('student_targets')
      .update({ completed: nextDone, completed_at: completedAt })
      .eq('id', target.id);

    if (updateErr) {
      setError(updateErr.message);
      loadTargets();
    }
  };

  const deleteTarget = async (id) => {
    setTargets((prev) => prev.filter((t) => t.id !== id));
    const { error: delErr } = await supabase.from('student_targets').delete().eq('id', id);
    if (delErr) {
      setError(delErr.message);
      loadTargets();
    }
  };

  const dailyTargets = targets.filter((t) => t.cadence === 'daily');
  const weeklyTargets = targets.filter((t) => t.cadence === 'weekly');

  const renderColumn = (heading, items, emptyText) => {
    const done = items.filter((i) => i.completed).length;
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-500" />
            {heading}
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {done} / {items.length} done
          </span>
        </div>
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {emptyText}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {items.map((item) => (
              <li
                key={item.id}
                className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <button
                  type="button"
                  onClick={() => toggleTarget(item)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm ${
                        item.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400 flex items-center gap-1 font-mono">
                      <CalendarDays className="w-3 h-3" />
                      <span>{item.target_date}</span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteTarget(item.id)}
                  aria-label="Delete target"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Add Target Form */}
      <form
        onSubmit={addTarget}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <div className="font-bold text-sm">Add a Daily or Weekly Target</div>
        {error && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Solve 2 Codeforces STL problems and log mistakes"
            className="sm:col-span-6 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={cadence}
            onChange={(e) => setCadence(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading targets...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {renderColumn(
            'Daily Targets',
            dailyTargets,
            'No daily targets yet. Add one above to track today’s study goal.'
          )}
          {renderColumn(
            'Weekly Targets',
            weeklyTargets,
            'No weekly targets yet. Add your milestone for this week.'
          )}
        </div>
      )}
    </div>
  );
}
