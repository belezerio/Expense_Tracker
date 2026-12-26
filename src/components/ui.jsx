import { useEffect } from 'react'
import {
  X,
  IndianRupee,
  Utensils,
  Car,
  ShoppingBag,
  Film,
  HeartPulse,
  Receipt,
  GraduationCap,
  Package,
  ArrowDownLeft,
  CalendarClock,
} from 'lucide-react'

export const fmt = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fmtCompact = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export const CATEGORIES = [
  'Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Bills', 'Education', 'General',
]

// Refined, accessible palette that looks crisp on light surfaces
export const TAG_PALETTE = [
  '#2563EB', // royal blue
  '#059669', // forest green
  '#7C3AED', // indigo violet
  '#D97706', // warm amber
  '#DC2626', // crimson
  '#0891B2', // cyan teal
  '#DB2777', // rose
  '#4F46E5', // indigo
  '#EA580C', // burnt orange
  '#475569', // slate
]

// Convert hex to readable pill styling on white background (handles legacy bright pastels too)
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return null
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean
  if (full.length !== 6) return null
  const num = parseInt(full, 16)
  if (Number.isNaN(num)) return null
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

export function tagTextColor(hex) {
  const rgb = hexToRgb(hex)
  if (!rgb) return '#334155'
  // Relative luminance check; darken bright pastel hexes for legibility on light backgrounds
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255
  if (lum > 0.62) {
    const f = 0.52
    return `rgb(${Math.round(rgb.r * f)}, ${Math.round(rgb.g * f)}, ${Math.round(rgb.b * f)})`
  }
  return hex
}

export function tagPillStyle(color = '#475569') {
  const rgb = hexToRgb(color)
  const bg = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.11)` : '#F1F5F9'
  const border = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.24)` : '#E2E8F0'
  return {
    backgroundColor: bg,
    borderColor: border,
    color: tagTextColor(color),
  }
}

export const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-slate-900 placeholder-slate-400 outline-none transition-all focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10'

export const labelCls =
  'block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 mb-1.5'

export const btnPrimaryCls =
  'w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm px-4 py-3.5 rounded-xl transition-all'

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 active:scale-[0.98] border border-slate-200 text-slate-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition-all'

// ─── Brand Mark ───────────────────────────────────────────────
export function BrandMark({ size = 'md' }) {
  const box = size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl'
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18
  return (
    <div className={`${box} bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-sm`}>
      <IndianRupee size={iconSize} strokeWidth={2.4} />
    </div>
  )
}

// ─── Category / Transaction Icon ─────────────────────────────
const CAT_CONFIG = {
  Food:          { icon: Utensils,      bg: 'bg-orange-50',  text: 'text-orange-600'  },
  Transport:     { icon: Car,           bg: 'bg-sky-50',     text: 'text-sky-600'     },
  Shopping:      { icon: ShoppingBag,   bg: 'bg-pink-50',    text: 'text-pink-600'    },
  Entertainment: { icon: Film,          bg: 'bg-violet-50',  text: 'text-violet-600'  },
  Health:        { icon: HeartPulse,    bg: 'bg-rose-50',    text: 'text-rose-600'    },
  Bills:         { icon: Receipt,       bg: 'bg-indigo-50',  text: 'text-indigo-600'  },
  Education:     { icon: GraduationCap, bg: 'bg-blue-50',    text: 'text-blue-600'    },
  General:       { icon: Package,       bg: 'bg-slate-100',  text: 'text-slate-600'   },
}

export function TransactionIcon({ category, isCredit, isEmi }) {
  if (isCredit) {
    return (
      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
        <ArrowDownLeft size={18} strokeWidth={2.2} />
      </div>
    )
  }
  if (isEmi) {
    return (
      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
        <CalendarClock size={18} strokeWidth={2} />
      </div>
    )
  }
  const cfg = CAT_CONFIG[category] || CAT_CONFIG.General
  const Icon = cfg.icon
  return (
    <div className={`w-10 h-10 rounded-xl ${cfg.bg} ${cfg.text} flex items-center justify-center shrink-0`}>
      <Icon size={18} strokeWidth={2} />
    </div>
  )
}

// ─── Tag Pill ─────────────────────────────────────────────────
export function TagPill({ tag, onRemove, small }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium leading-none ${
        small ? 'text-[11px] px-2 py-1' : 'text-xs px-2.5 py-1.5'
      }`}
      style={tagPillStyle(tag.color)}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: tagTextColor(tag.color) }}
      />
      {tag.name}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(tag.id)}
          aria-label={`Remove ${tag.name}`}
          className="ml-0.5 hover:opacity-60 transition-opacity"
        >
          <X size={12} strokeWidth={2.5} />
        </button>
      )}
    </span>
  )
}

// ─── Bottom Sheet (Mobile) / Dialog (Desktop) ─────────────────
export function Modal({ open, onClose, title, subtitle, wide, children }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/45 backdrop-blur-[2px] animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${wide ? 'sm:max-w-xl' : 'sm:max-w-md'} sm:mx-4 bg-white rounded-t-[24px] sm:rounded-2xl shadow-sheet sm:shadow-elevated flex flex-col max-h-[92dvh] animate-sheet-up`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 sm:py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 text-base leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 -mr-1 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors shrink-0"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        {/* Scrollable body */}
        <div
          className="px-5 py-4 overflow-y-auto flex-1 overscroll-contain"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>

        {/* iOS safe area */}
        <div className="shrink-0 safe-bottom sm:hidden" />
      </div>
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white border border-dashed border-slate-200 rounded-2xl px-6 py-10 text-center">
      {Icon && (
        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Icon size={20} strokeWidth={1.8} />
        </div>
      )}
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
