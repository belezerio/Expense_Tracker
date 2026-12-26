import {
  Home,
  ArrowDownLeft,
  Plus,
  CalendarClock,
  BarChart3,
} from 'lucide-react'

/**
 * Fixed mobile bottom navigation bar styled like a native iOS / Android fintech app.
 */
export function MobileBottomNav({
  active = 'home',
  pendingCount = 0,
  onHome,
  onDebts,
  onAdd,
  onEmis,
  onAnalytics,
}) {
  const itemCls = (isActive) =>
    `flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
      isActive ? 'text-slate-900' : 'text-slate-400 active:text-slate-600'
    }`

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200/80 shadow-nav"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-around px-2 h-16">
        <button type="button" onClick={onHome} className={itemCls(active === 'home')}>
          <Home size={20} strokeWidth={active === 'home' ? 2.4 : 1.8} />
          <span>Home</span>
        </button>

        <button type="button" onClick={onDebts} className={`relative ${itemCls(active === 'debts')}`}>
          <div className="relative">
            <ArrowDownLeft size={20} strokeWidth={active === 'debts' ? 2.4 : 1.8} />
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {pendingCount > 9 ? '9+' : pendingCount}
              </span>
            )}
          </div>
          <span>Debts</span>
        </button>

        {/* Center primary action button */}
        <div className="flex-1 flex items-center justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add expense"
            className="w-12 h-12 -mt-4 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-slate-900/25 ring-4 ring-white transition-transform"
          >
            <Plus size={23} strokeWidth={2.5} />
          </button>
        </div>

        <button type="button" onClick={onEmis} className={itemCls(active === 'emis')}>
          <CalendarClock size={20} strokeWidth={active === 'emis' ? 2.4 : 1.8} />
          <span>EMIs</span>
        </button>

        <button type="button" onClick={onAnalytics} className={itemCls(active === 'analytics')}>
          <BarChart3 size={20} strokeWidth={active === 'analytics' ? 2.4 : 1.8} />
          <span>Insights</span>
        </button>
      </div>
    </nav>
  )
}
