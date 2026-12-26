import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Tag,
  TrendingUp,
  Calendar,
  ReceiptText,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import {
  TransactionIcon,
  TagPill,
  EmptyState,
  fmt,
  fmtCompact,
  MONTHS,
  MONTHS_FULL,
  tagTextColor,
  tagPillStyle,
} from '../components/ui'

// ─── Data Fetching ────────────────────────────────────────────
async function fetchAnalyticsData(userId) {
  const now = new Date()
  const currentYear = now.getFullYear()

  const [txnRes, winRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('id, title, total_amount, my_amount, category, date, month, year, emi_id')
      .eq('user_id', userId)
      .gte('year', currentYear - 1)
      .order('date', { ascending: false }),
    supabase
      .from('winnings')
      .select('id, title, amount, month, year, created_at')
      .eq('user_id', userId)
      .gte('year', currentYear - 1)
      .order('created_at', { ascending: false }),
  ])

  const txns = txnRes.data ?? []
  const wins = winRes.data ?? []

  if (txnRes.error || (txns.length === 0 && wins.length === 0)) {
    return { months: [], tags: [], txns: [], spendOf: (t) => Number(t.my_amount) }
  }

  const ids = txns.map(t => t.id)

  let tagMap = {}
  if (ids.length > 0) {
    try {
      const { data: ttRows } = await supabase
        .from('transaction_tags')
        .select('transaction_id, tags( id, name, color )')
        .in('transaction_id', ids)
      ;(ttRows ?? []).forEach(row => {
        if (!tagMap[row.transaction_id]) tagMap[row.transaction_id] = []
        if (row.tags) tagMap[row.transaction_id].push(row.tags)
      })
    } catch {
      // transaction_tags table may not exist
    }
  }

  let debtMap = {}
  if (ids.length > 0) {
    try {
      const { data: debtRows } = await supabase
        .from('debts')
        .select('transaction_id, amount, is_settled')
        .eq('user_id', userId)
        .in('transaction_id', ids)
      ;(debtRows ?? []).forEach(d => {
        if (!debtMap[d.transaction_id]) {
          debtMap[d.transaction_id] = { hasUnsettled: false, unsettledAmount: 0 }
        }
        if (!d.is_settled) {
          debtMap[d.transaction_id].hasUnsettled = true
          debtMap[d.transaction_id].unsettledAmount += Number(d.amount)
        }
      })
    } catch {
      // ignore
    }
  }

  const enriched = txns.map(t => ({
    ...t,
    txn_tags: tagMap[t.id] ?? [],
    debtInfo: debtMap[t.id] ?? { hasUnsettled: false, unsettledAmount: 0 },
  }))

  const spendOf = (t) => {
    if (Number(t.my_amount) < 0) return Number(t.my_amount)
    if (t.debtInfo?.hasUnsettled) return Number(t.total_amount)
    return Number(t.my_amount)
  }

  const monthMap = {}
  enriched.forEach(t => {
    const key = `${t.year}-${String(t.month).padStart(2, '0')}`
    if (!monthMap[key]) {
      monthMap[key] = { year: t.year, month: t.month, txns: [], total: 0, income: 0 }
    }
    monthMap[key].txns.push(t)
    const spend = spendOf(t)
    if (spend > 0) monthMap[key].total += spend
  })

  wins.forEach(w => {
    const key = `${w.year}-${String(w.month).padStart(2, '0')}`
    if (!monthMap[key]) {
      monthMap[key] = { year: w.year, month: w.month, txns: [], total: 0, income: 0 }
    }
    monthMap[key].income += Number(w.amount || 0)
  })

  const months = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => ({ key, ...val }))

  const tagSet = {}
  enriched.forEach(t => t.txn_tags.forEach(tag => { tagSet[tag.id] = tag }))
  const tags = Object.values(tagSet)

  return { months, tags, txns: enriched, spendOf }
}

// ─── SVG Donut Chart ──────────────────────────────────────────
function DonutChart({ segments, size = 132, thickness = 22, centerLabel, centerSub }) {
  const r = (size - thickness) / 2
  const circ = 2 * Math.PI * r
  const cx = size / 2
  const cy = size / 2
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let cum = 0

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {total === 0 ? (
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E2E8F0" strokeWidth={thickness} />
        ) : (
          segments.map((seg, i) => {
            const pct = seg.value / total
            const dash = pct * circ
            const offset = circ - cum * circ
            cum += pct
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={tagTextColor(seg.color)}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={offset}
                style={{
                  transition: 'stroke-dasharray 0.7s ease',
                  transformOrigin: 'center',
                  transform: 'rotate(-90deg)',
                }}
              />
            )
          })
        )}
        <circle cx={cx} cy={cy} r={r - thickness / 2 - 1} fill="#FFFFFF" />
      </svg>
      {(centerLabel || centerSub) && (
        <div className="absolute text-center pointer-events-none px-2">
          {centerSub && <p className="text-[10px] font-medium text-slate-400 leading-tight">{centerSub}</p>}
          {centerLabel && <p className="text-xs font-bold text-slate-900 tabular-nums leading-tight mt-0.5">{centerLabel}</p>}
        </div>
      )}
    </div>
  )
}

// ─── Horizontal Progress Bar ──────────────────────────────────
function HBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const safeColor = tagTextColor(color)
  return (
    <div className="flex items-center gap-3">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: safeColor }} />
      <span className="w-24 text-xs font-medium text-slate-600 truncate shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: safeColor }}
        />
      </div>
      <span className="text-xs font-semibold text-slate-900 tabular-nums w-20 text-right shrink-0">
        {fmtCompact(value)}
      </span>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// ANALYTICS
// ════════════════════════════════════════════════════════════
export default function Analytics() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(null)
  const [view, setView] = useState('overview') // 'overview' | 'month'
  const [activeTag, setActiveTag] = useState(null)

  useEffect(() => {
    if (!user) return
    fetchAnalyticsData(user.id).then(d => {
      setData(d)
      if (d.months.length > 0) setSelectedMonth(d.months[d.months.length - 1].key)
      setLoading(false)
    })
  }, [user])

  const currentMonthData = data?.months.find(m => m.key === selectedMonth)
  const spendOf = data?.spendOf ?? ((t) => Number(t.my_amount))

  const buildTagBreakdown = (txns) => {
    const map = {}
    txns.forEach(t => {
      const spend = spendOf(t)
      if (spend <= 0) return
      t.txn_tags.forEach(tag => {
        if (!map[tag.id]) map[tag.id] = { tag, val: 0, count: 0 }
        map[tag.id].val += spend
        map[tag.id].count++
      })
    })
    return Object.values(map).sort((a, b) => b.val - a.val)
  }

  const monthTagBreakdown = currentMonthData ? buildTagBreakdown(currentMonthData.txns) : []
  const allTimeTagBreakdown = data ? buildTagBreakdown(data.txns) : []

  const dayBreakdown = (() => {
    if (!currentMonthData) return {}
    const map = {}
    currentMonthData.txns.forEach(t => {
      const spend = spendOf(t)
      if (spend <= 0) return
      const day = new Date(t.date).getDate()
      map[day] = (map[day] || 0) + spend
    })
    return map
  })()
  const maxDay = Math.max(...Object.values(dayBreakdown), 1)

  const allTimeTxns = data?.txns.filter(t => spendOf(t) > 0) ?? []
  const allTimeSpend = allTimeTxns.reduce((s, t) => s + spendOf(t), 0)
  const allTimeIncome = data?.months.reduce((s, m) => s + m.income, 0) ?? 0
  const avgMonthly = data?.months.length
    ? data.months.reduce((s, m) => s + Math.max(m.total, 0), 0) / data.months.length
    : 0
  const maxMonthVal = Math.max(
    ...(data?.months.map(m => Math.max(m.total, m.income, 0)) ?? [0]),
    1
  )

  const filteredTxns = (() => {
    if (!currentMonthData) return []
    const txns = currentMonthData.txns
    if (!activeTag) return txns
    return txns.filter(t => t.txn_tags.some(tg => tg.id === activeTag))
  })()

  const daysInMonth = currentMonthData
    ? new Date(currentMonthData.year, currentMonthData.month, 0).getDate()
    : 31

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#F5F6F8] flex items-center justify-center">
        <div className="w-7 h-7 border-[2.5px] border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    )
  }

  if (!data || data.months.length === 0) {
    return (
      <div className="min-h-dvh bg-[#F5F6F8] flex flex-col">
        <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/75 safe-top">
          <div className="max-w-3xl mx-auto px-4 h-14 sm:h-16 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-9 h-9 -ml-1 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={19} />
            </button>
            <h1 className="font-bold text-slate-900 text-[15px]">Insights</h1>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <EmptyState
            icon={BarChart3}
            title="No insights yet"
            description="Add a few expenses or salary credits on your dashboard to unlock charts and breakdowns."
            action={
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
              >
                Back to dashboard
              </button>
            }
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-slate-900 pb-12">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/75 safe-top">
        <div className="max-w-3xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              aria-label="Back to dashboard"
              className="w-9 h-9 -ml-1.5 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft size={19} />
            </button>
            <span className="font-bold tracking-tight text-slate-900 text-[15px]">Insights</span>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100">
            {[
              { key: 'overview', label: 'Overview', icon: TrendingUp },
              { key: 'month', label: 'Monthly', icon: Calendar },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  view === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon size={13} strokeWidth={2.2} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-4 sm:space-y-5">
        {/* ══════════════ OVERVIEW ══════════════ */}
        {view === 'overview' && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-card">
                <p className="text-[11px] font-medium text-slate-500">Total spent</p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums mt-1 truncate">
                  {fmtCompact(allTimeSpend)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">{allTimeTxns.length} expenses</p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-card">
                <p className="text-[11px] font-medium text-slate-500">Total credited</p>
                <p className="text-lg sm:text-xl font-bold text-emerald-700 tabular-nums mt-1 truncate">
                  +{fmtCompact(allTimeIncome)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Salary & income</p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-card">
                <p className="text-[11px] font-medium text-slate-500">Monthly avg</p>
                <p className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums mt-1 truncate">
                  {fmtCompact(avgMonthly)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {data.months.length} month{data.months.length !== 1 ? 's' : ''}
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-card">
                <p className="text-[11px] font-medium text-slate-500">Top tag</p>
                <div className="flex items-center gap-1.5 mt-1">
                  {allTimeTagBreakdown[0] && (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: tagTextColor(allTimeTagBreakdown[0].tag.color) }}
                    />
                  )}
                  <p className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                    {allTimeTagBreakdown[0]?.tag.name ?? '—'}
                  </p>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {allTimeTagBreakdown[0] ? fmtCompact(allTimeTagBreakdown[0].val) : 'No tags yet'}
                </p>
              </div>
            </div>

            {/* Monthly spend vs credits bar chart */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card">
              <div className="flex items-start justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Monthly cash flow</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Tap any month to inspect details</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm bg-emerald-500" />
                    In
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm bg-slate-900" />
                    Out
                  </span>
                </div>
              </div>

              <div className="flex items-end gap-2 sm:gap-3 h-40">
                {data.months.map(m => {
                  const outPct = maxMonthVal > 0 ? (Math.max(m.total, 0) / maxMonthVal) * 100 : 0
                  const inPct = maxMonthVal > 0 ? (Math.max(m.income, 0) / maxMonthVal) * 100 : 0
                  const isSelected = m.key === selectedMonth
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => { setSelectedMonth(m.key); setView('month') }}
                      className="flex-1 flex flex-col items-center gap-2 h-full group"
                    >
                      <div className="w-full flex-1 flex items-end justify-center gap-1">
                        <div
                          title={`Credited: ${fmt(m.income)}`}
                          className={`w-2.5 sm:w-3.5 rounded-t-md bg-emerald-500 transition-all duration-500 ${
                            isSelected ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
                          }`}
                          style={{ height: m.income > 0 ? `${Math.max(inPct, 4)}%` : 3 }}
                        />
                        <div
                          title={`Spent: ${fmt(m.total)}`}
                          className={`w-2.5 sm:w-3.5 rounded-t-md bg-slate-900 transition-all duration-500 ${
                            isSelected ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
                          }`}
                          style={{ height: m.total > 0 ? `${Math.max(outPct, 4)}%` : 3 }}
                        />
                      </div>
                      <span className={`text-[11px] font-medium leading-none ${
                        isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400 group-hover:text-slate-700'
                      }`}>
                        {MONTHS[m.month - 1]}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="flex justify-between mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-400 tabular-nums">
                <span>₹0</span>
                <span>{fmtCompact(maxMonthVal / 2)}</span>
                <span>{fmtCompact(maxMonthVal)}</span>
              </div>
            </div>

            {/* All-time tag breakdown */}
            {allTimeTagBreakdown.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">Spend by tag</h2>
                  <div className="space-y-3">
                    {allTimeTagBreakdown.slice(0, 8).map(({ tag, val }) => (
                      <HBar
                        key={tag.id}
                        label={tag.name}
                        value={val}
                        max={allTimeTagBreakdown[0].val}
                        color={tag.color}
                      />
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">Distribution</h2>
                  <div className="flex items-center gap-5">
                    <DonutChart
                      segments={allTimeTagBreakdown.map(({ tag, val }) => ({ color: tag.color, value: val }))}
                      centerSub="Tagged"
                      centerLabel={fmtCompact(allTimeTagBreakdown.reduce((s, x) => s + x.val, 0))}
                    />
                    <div className="flex-1 space-y-2 min-w-0">
                      {allTimeTagBreakdown.slice(0, 6).map(({ tag, val }) => {
                        const total = allTimeTagBreakdown.reduce((s, x) => s + x.val, 0)
                        return (
                          <div key={tag.id} className="flex items-center gap-2">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: tagTextColor(tag.color) }}
                            />
                            <span className="text-xs text-slate-600 flex-1 truncate">{tag.name}</span>
                            <span className="text-xs font-semibold text-slate-900 tabular-nums">
                              {total > 0 ? Math.round((val / total) * 100) : 0}%
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Tag}
                title="No tagged expenses yet"
                description="Add tags to your expenses to see category breakdowns and spending share."
              />
            )}
          </>
        )}

        {/* ══════════════ MONTHLY ══════════════ */}
        {view === 'month' && (
          <>
            {/* Month pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {data.months.map(m => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => { setSelectedMonth(m.key); setActiveTag(null) }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    m.key === selectedMonth
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {MONTHS[m.month - 1]} {m.year}
                </button>
              ))}
            </div>

            {currentMonthData && (
              <>
                {/* Monthly summary card */}
                <div className="bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-elevated">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        {MONTHS_FULL[currentMonthData.month - 1]} {currentMonthData.year}
                      </p>
                      <p className="text-3xl font-bold tracking-[-0.03em] tabular-nums mt-1">
                        {fmt(Math.max(currentMonthData.total, 0))}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Total spent · {currentMonthData.txns.length} transactions
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-medium text-slate-400">Credited</p>
                      <p className="text-base font-bold text-emerald-300 tabular-nums mt-0.5">
                        +{fmtCompact(currentMonthData.income)}
                      </p>
                    </div>
                  </div>

                  {/* Daily spend spark bars */}
                  <div>
                    <p className="text-[11px] font-medium text-slate-400 mb-2">Daily spending</p>
                    <div className="flex gap-[2px] items-end h-11">
                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const day = i + 1
                        const val = dayBreakdown[day] || 0
                        const pct = maxDay > 0 ? (val / maxDay) * 100 : 0
                        return (
                          <div key={day} className="flex-1 flex flex-col justify-end h-full">
                            <div
                              title={val > 0 ? `Day ${day}: ${fmt(val)}` : undefined}
                              className="w-full rounded-t-[2px] transition-all"
                              style={{
                                height: val > 0 ? `${Math.max(pct, 12)}%` : '2px',
                                backgroundColor: val > 0 ? `rgba(255,255,255,${0.35 + (pct / 100) * 0.65})` : 'rgba(255,255,255,0.1)',
                              }}
                            />
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 mt-1.5 tabular-nums">
                      <span>1</span>
                      <span>{Math.ceil(daysInMonth / 2)}</span>
                      <span>{daysInMonth}</span>
                    </div>
                  </div>
                </div>

                {/* Month tag breakdown */}
                {monthTagBreakdown.length > 0 && (
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">Filter by tag</h2>
                      {activeTag && (
                        <button
                          type="button"
                          onClick={() => setActiveTag(null)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                        >
                          Clear filter
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {monthTagBreakdown.map(({ tag, count }) => {
                        const isActive = activeTag === tag.id
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => setActiveTag(isActive ? null : tag.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${
                              isActive ? 'ring-2 ring-slate-900/20 opacity-100' : 'opacity-75 hover:opacity-100'
                            }`}
                            style={tagPillStyle(tag.color)}
                          >
                            {tag.name}
                            <span className="opacity-60">{count}</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="space-y-2.5 pt-2 border-t border-slate-100">
                      {monthTagBreakdown.map(({ tag, val }) => (
                        <HBar
                          key={tag.id}
                          label={tag.name}
                          value={val}
                          max={monthTagBreakdown[0].val}
                          color={tag.color}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Monthly transactions */}
                <div className="bg-white border border-slate-200/80 rounded-2xl shadow-card overflow-hidden">
                  <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Transactions
                      <span className="ml-2 text-xs font-medium text-slate-400">{filteredTxns.length}</span>
                    </h2>
                  </div>

                  {filteredTxns.length === 0 ? (
                    <div className="p-8">
                      <EmptyState icon={ReceiptText} title="No matching transactions" />
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                      {filteredTxns.map(t => {
                        const isCredit = Number(t.my_amount) < 0
                        const hasUnsettledDebt = t.debtInfo?.hasUnsettled
                        const displayAmt = isCredit ? Math.abs(Number(t.my_amount)) : spendOf(t)
                        return (
                          <div key={t.id} className="px-4 py-3 flex items-center gap-3">
                            <TransactionIcon category={t.category} isCredit={isCredit} isEmi={!!t.emi_id} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-xs text-slate-500">
                                  {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                </span>
                                {hasUnsettledDebt && (
                                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-full">
                                    {fmtCompact(t.debtInfo.unsettledAmount)} pending
                                  </span>
                                )}
                              </div>
                              {t.txn_tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {t.txn_tags.map(tag => <TagPill key={tag.id} tag={tag} small />)}
                                </div>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <p className={`text-sm font-bold tabular-nums ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                                {isCredit ? '+' : '−'}{fmt(displayAmt)}
                              </p>
                              {hasUnsettledDebt && (
                                <p className="text-[11px] text-slate-400 tabular-nums">
                                  Share {fmtCompact(t.my_amount)}
                                </p>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
