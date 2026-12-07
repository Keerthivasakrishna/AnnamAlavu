import { CalendarDays, Scale, Settings } from 'lucide-react';

interface HeaderProps {
  onJumpToToday: () => void;
  onOpenGoalsBody: () => void;
  onOpenHeatmap: () => void;
  onOpenSettings: () => void;
}

export function Header({
  onJumpToToday,
  onOpenGoalsBody,
  onOpenHeatmap,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full overflow-x-hidden border-b border-slate-200/70 bg-[#F8FAFC]/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-3 min-[375px]:px-4 sm:px-6">
        {/* Left: Brand Emblem & Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onJumpToToday();
          }}
          className="font-display flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl"
        >
          <img
            src="/icons/emblem-128.png"
            alt="Annam Alavu"
            className="h-8 w-8 rounded-full object-contain shadow-xs sm:h-9 sm:w-9"
          />
          <span>
            Annam{' '}
            <span className="text-[var(--accent-600)] dark:text-[var(--accent-text-dark)]">
              Alavu
            </span>
          </span>
        </a>

        {/* Right: Goals & Body, Consistency Heatmap, Settings */}
        <div className="flex shrink-0 items-center gap-1.5 min-[375px]:gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenGoalsBody}
            aria-label="Open Goals and Weight/Body"
            title="Goals & Weight/Body"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[var(--accent-700)] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[var(--accent-text-dark)] min-[375px]:h-11 min-[375px]:w-11 sm:w-12"
          >
            <Scale className="h-[22px] w-[22px] sm:h-6 sm:w-6" />
          </button>
          <button
            type="button"
            onClick={onOpenHeatmap}
            aria-label="Open 90-day consistency heatmap"
            title="90-Day Consistency"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[var(--accent-700)] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[var(--accent-text-dark)] min-[375px]:h-11 min-[375px]:w-11 sm:w-12"
          >
            <CalendarDays className="h-[22px] w-[22px] sm:h-6 sm:w-6" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 min-[375px]:h-11 min-[375px]:w-11 sm:w-12"
          >
            <Settings className="h-[22px] w-[22px] sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>
    </header>
  );
}
