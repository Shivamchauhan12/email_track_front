export default function Brand({ compact = false, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <img src="/inboxorbit-logo.png" alt="" className={compact ? 'h-8 w-8 object-contain' : 'h-10 w-10 object-contain'} />
      <span className={`${compact ? 'text-lg' : 'text-xl'} font-black tracking-tight ${light ? 'text-white' : 'text-slate-950 dark:text-white'}`}>
        Inbox<span className="text-indigo-600 dark:text-cyan-400">Orbit</span>
      </span>
    </div>
  );
}
