import { Database, KeyRound, ShieldCheck, Terminal } from 'lucide-react';

export default function SetupRequired() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-2xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Connect Supabase to Activate Your Platform</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              The frontend is live, and it just needs your free Supabase URL &amp; anon key to enable student logins, saved progress, and your Admin dashboard.
            </p>
          </div>
        </div>

        <ol className="space-y-4 text-sm">
          <li className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-500" />
              1. Run <code className="font-mono text-indigo-600 dark:text-indigo-400">supabase/schema.sql</code>
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              Create a free project at{' '}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 dark:text-indigo-400 underline"
              >
                supabase.com
              </a>
              , open <strong>SQL Editor</strong>, and run the entire <code className="font-mono">supabase/schema.sql</code> file from this repo.
            </p>
          </li>

          <li className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-indigo-500" />
              2. Add GitHub Actions Secrets (or local <code className="font-mono">site/.env</code>)
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <strong>GitHub Repo → Settings → Secrets and variables → Actions</strong>, then re-run the deploy workflow.
            </p>
          </li>

          <li className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
              3. Promote Your Account to Admin
            </div>
            <p className="text-slate-600 dark:text-slate-400">
              Sign up on the site, then run the single SQL <code className="font-mono">update public.profiles set role = &apos;admin&apos;</code> query shown in <code className="font-mono">SETUP.md</code>.
            </p>
          </li>
        </ol>
      </div>
    </div>
  );
}
