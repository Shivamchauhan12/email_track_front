import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, CheckCircle2, FileUp, LayoutTemplate, ListFilter, MailCheck, Orbit, Send, ShieldCheck, Users } from 'lucide-react';
import Brand from '../components/Brand';
import RegisterForm from '../components/RegisterForm';

const features = [
  [Send, 'Personalized campaigns', 'Build HTML and plain-text campaigns with contact-level merge fields.'],
  [BarChart3, 'Engagement analytics', 'Understand opens, clicks, links, and recipient engagement from one dashboard.'],
  [LayoutTemplate, 'Reusable templates', 'Create a consistent email library and launch campaigns faster.'],
  [ListFilter, 'Shared smart lists', 'Give your team one searchable contact and audience workspace.'],
  [FileUp, 'Secure attachments', 'Send up to three PDFs or videos with a combined 5 MB campaign limit.'],
  [ShieldCheck, 'Your SMTP identity', 'Every account sends through its own verified SMTP configuration.']
];

const useCases = [
  ['Sales outreach', 'Send focused introductions and track which links earn attention.'],
  ['Recruitment', 'Share roles, portfolios, PDFs, and interview information at scale.'],
  ['Product launches', 'Announce releases with polished templates and measurable calls to action.'],
  ['Customer onboarding', 'Guide new customers through repeatable, personalized email journeys.'],
  ['Events and communities', 'Invite members, distribute resources, and monitor engagement.'],
  ['Internal announcements', 'Coordinate teams with shared lists and accountable delivery records.']
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Brand compact />
          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-cyan-400">Features</a>
            <a href="#use-cases" className="hover:text-indigo-600 dark:hover:text-cyan-400">Use cases</a>
            <a href="#register" className="hover:text-indigo-600 dark:hover:text-cyan-400">Get started</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-cyan-400">Sign in</Link>
            <a href="#register" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-indigo-700">Start free</a>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-slate-950">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(79,70,229,.38),transparent_32%),radial-gradient(circle_at_85%_35%,rgba(6,182,212,.2),transparent_26%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.08fr_.92fr] lg:px-8 lg:py-32">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[.16em] text-cyan-300">
                <Orbit className="h-4 w-4" /> Campaigns with a clearer signal
              </div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl">Send confidently.<br /><span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">See what resonates.</span></h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">InboxOrbit brings campaign creation, shared audiences, secure SMTP sending, attachments, and engagement analytics into one focused workspace.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-slate-950 hover:bg-cyan-50">Create your account <ArrowRight className="h-4 w-4" /></a>
                <a href="#features" className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3.5 font-bold text-white hover:bg-white/10">Explore capabilities</a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
                {['Bring your own SMTP', 'Team-aware permissions', 'Built-in unsubscribe'].map(item => <span key={item} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-cyan-400" />{item}</span>)}
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-lg">
              <div className="absolute -inset-8 rounded-full bg-indigo-500/20 blur-3xl" />
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[.07] p-4 shadow-2xl backdrop-blur">
                <div className="rounded-2xl bg-white p-5 dark:bg-slate-900">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                    <Brand compact />
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Campaign live</span>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    {[['1,248', 'Delivered'], ['48.6%', 'Opened'], ['12.4%', 'Clicked']].map(([value, label]) => <div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xl font-black text-slate-900 dark:text-white">{value}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p></div>)}
                  </div>
                  <div className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50 dark:bg-indigo-950"><MailCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" /></div><div><p className="font-bold text-slate-900 dark:text-white">Product launch</p><p className="text-xs text-slate-500 dark:text-slate-400">Sending steadily through verified SMTP</p></div></div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full w-4/5 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500" /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl"><p className="text-sm font-black uppercase tracking-[.18em] text-indigo-600">One campaign workspace</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Everything your team needs to move from contact to insight.</h2></div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map(([Icon, title, description]) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/60"><div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 dark:bg-indigo-950"><Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" /></div><h3 className="mt-5 text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p></article>)}
          </div>
        </section>

        <section id="use-cases" className="bg-slate-50 py-20 dark:bg-slate-900/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
              <div><p className="text-sm font-black uppercase tracking-[.18em] text-cyan-600 dark:text-cyan-400">Built for real workflows</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">One platform, many reasons to reach out.</h2><p className="mt-5 leading-7 text-slate-600 dark:text-slate-400">Keep campaigns organized whether you are nurturing leads, hiring talent, launching products, or helping customers succeed.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {useCases.map(([title, description]) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h3 className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-4 w-4 text-cyan-500" />{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p></div>)}
              </div>
            </div>
          </div>
        </section>

        <section id="register" className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div><div className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white"><Users className="h-7 w-7" /></div><h2 className="mt-6 text-3xl font-black tracking-tight sm:text-4xl">Create your workspace access.</h2><p className="mt-4 max-w-xl leading-7 text-slate-600 dark:text-slate-400">Register as a subadmin, connect your SMTP account securely, and start building campaigns with your shared audience database.</p><ul className="mt-7 space-y-3 text-sm font-semibold text-slate-700 dark:text-slate-300">{['Encrypted SMTP credentials', 'Creator-based edit and delete permissions', 'Superadmin oversight across the workspace'].map(item => <li key={item} className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />{item}</li>)}</ul></div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-indigo-100 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-indigo-950/30"><h3 className="text-xl font-black">Start with InboxOrbit</h3><p className="mb-6 mt-1 text-sm text-slate-500 dark:text-slate-400">Your SMTP setup comes next.</p><RegisterForm /></div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-950 py-10 text-slate-400 dark:border-slate-800"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 sm:flex-row sm:px-6 lg:px-8"><Brand compact light /><p className="text-sm">Responsible campaigns. Clearer engagement.</p></div></footer>
    </div>
  );
}
