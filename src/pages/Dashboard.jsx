import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Wallet,
  Plus,
  SlidersHorizontal,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Tag,
  CalendarClock,
  BarChart3,
  LogOut,
  Check,
  CheckCheck,
  ChevronRight,
  ChevronDown,
  Trash2,
  X,
  ReceiptText,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  getBankBalanceSnapshot,
  setBankBalance,
  getBudget,
  getTags,
  createTag,
  deleteTag,
  getFriends,
  addFriend,
  deleteFriend,
  getFriendDebts,
  getTransactions,
  addTransaction,
  deleteTransaction,
  addDebts,
  getPendingDebts,
  settleDebt,
  settleAllFriendDebts,
  getWinnings,
  getRecentWinnings,
  addWinning,
  deleteWinning,
  getEmis,
  addEmi,
  deleteEmi,
  payEmi,
  unpayEmi,
  currentMonth,
  currentYear,
} from '../lib/db'
import {
  BrandMark,
  Modal,
  TagPill,
  TransactionIcon,
  EmptyState,
  fmt,
  fmtCompact,
  MONTHS,
  MONTHS_FULL,
  CATEGORIES,
  TAG_PALETTE,
  tagPillStyle,
  inputCls,
  labelCls,
  btnPrimaryCls,
} from '../components/ui'
import { MobileBottomNav } from '../components/AppShell'

const CREDIT_PRESETS = ['Salary credited', 'Freelance', 'Bonus', 'Refund', 'Cashback']

// ─── Tag Selector ─────────────────────────────────────────────
function TagSelector({ allTags, selectedIds, onChange, onCreateTag }) {
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState(TAG_PALETTE[0])
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  const toggle = (id) => {
    onChange(selectedIds.includes(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id])
  }

  const handleCreate = async () => {
    if (!newTagName.trim()) return
    setLoading(true)
    const tag = await onCreateTag(newTagName.trim(), newTagColor)
    if (tag) {
      onChange([...selectedIds, tag.id])
      setNewTagName('')
      setCreating(false)
    }
    setLoading(false)
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {allTags.map(tag => {
          const active = selectedIds.includes(tag.id)
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggle(tag.id)}
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-full border font-medium transition-all active:scale-95 ${
                active ? 'ring-2 ring-slate-900/15 opacity-100' : 'opacity-70 hover:opacity-100'
              }`}
              style={tagPillStyle(tag.color)}
            >
              {active && <Check size={12} strokeWidth={2.6} />}
              {tag.name}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => {
            setCreating(v => !v)
            setTimeout(() => inputRef.current?.focus(), 80)
          }}
          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full border border-dashed border-slate-300 text-slate-600 hover:border-slate-500 hover:text-slate-900 font-medium transition-colors"
        >
          {creating ? <X size={12} /> : <Plus size={12} />}
          {creating ? 'Cancel' : 'New tag'}
        </button>
      </div>

      {creating && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
          <div>
            <label className={labelCls}>Tag name</label>
            <input
              ref={inputRef}
              className={`${inputCls} bg-white`}
              placeholder="e.g. Groceries, Trip, Rent"
              value={newTagName}
              onChange={e => setNewTagName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleCreate() } }}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={labelCls}>Color</label>
            <div className="flex gap-2 flex-wrap">
              {TAG_PALETTE.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewTagColor(c)}
                  aria-label={`Color ${c}`}
                  className={`w-7 h-7 rounded-full transition-transform active:scale-90 ${
                    newTagColor === c ? 'ring-2 ring-slate-900 ring-offset-2 scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || !newTagName.trim()}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold text-xs rounded-xl transition-colors"
          >
            {loading ? 'Saving…' : `Create "${newTagName.trim() || 'tag'}"`}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Friend Select Dropdown ───────────────────────────────────
function FriendSelect({ friends, value, onChange, placeholder = 'Select friend' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const selected = friends.find(f => f.id === value)

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-left transition-all focus:border-slate-900"
      >
        <span className={`truncate ${selected ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
          {selected ? selected.name : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1 rounded-xl bg-white border border-slate-200 shadow-elevated overflow-hidden max-h-48 overflow-y-auto">
          {friends.map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => { onChange(f.id); setOpen(false) }}
              className={`w-full text-left px-3.5 py-2.5 text-sm transition-colors flex items-center justify-between ${
                value === f.id
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{f.name}</span>
              {value === f.id && <Check size={14} className="text-slate-900 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Friend Debt Detail Modal ─────────────────────────────────
function FriendDetailModal({ friend, open, onClose, onSettle, onSettleAll, userId }) {
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(false)
  const [settlingAll, setSettlingAll] = useState(false)

  useEffect(() => {
    if (!open || !friend) return
    setLoading(true)
    getFriendDebts(userId, friend.id).then(({ data }) => {
      setDebts(data)
      setLoading(false)
    })
  }, [open, friend, userId])

  const pending = debts.filter(d => !d.is_settled)
  const settled = debts.filter(d => d.is_settled)
  const totalOwed = pending.reduce((s, d) => s + Number(d.amount), 0)

  const handleSettleAll = async () => {
    if (!window.confirm(`Mark all ${pending.length} pending debts from ${friend.name} (${fmt(totalOwed)}) as collected?`)) return
    setSettlingAll(true)
    await onSettleAll(friend.id)
    setDebts(prev => prev.map(d => (d.is_settled ? d : { ...d, is_settled: true, settled_at: new Date().toISOString() })))
    setSettlingAll(false)
  }

  if (!friend) return null

  return (
    <Modal open={open} onClose={onClose} title={friend.name} subtitle="Split & settlement history" wide>
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl bg-amber-50 border border-amber-200/70 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-amber-700">Owes you</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{fmt(totalOwed)}</p>
              <p className="text-xs text-amber-700/80 mt-0.5">
                {pending.length} pending · {settled.length} settled
              </p>
            </div>
            {pending.length > 1 && (
              <button
                type="button"
                onClick={handleSettleAll}
                disabled={settlingAll}
                className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:scale-95 disabled:opacity-50 text-white font-semibold text-xs px-3.5 py-2.5 rounded-xl transition-all shrink-0"
              >
                {settlingAll ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCheck size={15} />
                )}
                Collect all
              </button>
            )}
          </div>

          {pending.length > 0 && (
            <div>
              <p className={labelCls}>Pending</p>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden bg-white">
                {pending.map(d => {
                  const txn = d.transactions
                  const tags = d.txn_tags || []
                  return (
                    <div key={d.id} className="p-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">{txn?.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {txn?.date && new Date(txn.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {txn?.note && <> · {txn.note}</>}
                        </p>
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {tags.map(t => <TagPill key={t.id} tag={t} small />)}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-sm font-bold text-amber-700 tabular-nums">{fmt(d.amount)}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSettle(d.id)
                            setDebts(prev => prev.map(x => (x.id === d.id ? { ...x, is_settled: true, settled_at: new Date().toISOString() } : x)))
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          <Check size={12} strokeWidth={2.6} />
                          Collect
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {settled.length > 0 && (
            <div>
              <p className={labelCls}>Settled history</p>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/70 overflow-hidden">
                {settled.map(d => (
                  <div key={d.id} className="px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-slate-500 line-through truncate">{d.transactions?.title}</p>
                      <p className="text-xs text-slate-400">
                        {d.transactions?.date && new Date(d.transactions.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        {d.settled_at && <> · Paid {new Date(d.settled_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-medium text-slate-400 tabular-nums line-through">{fmt(d.amount)}</span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                        Settled
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {debts.length === 0 && (
            <EmptyState
              icon={Users}
              title={`No splits with ${friend.name}`}
              description="When you split an expense with this friend, it will show up here."
            />
          )}
        </div>
      )}
    </Modal>
  )
}

// ════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════
export default function Dashboard() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'

  const [bankSnap, setBankSnap]           = useState({ isConfigured: false, currentBalance: null, updatedAt: null, allIncome: 0, allSpend: 0 })
  const [legacyBudget, setLegacyBudget]   = useState(null)
  const [transactions, setTxns]           = useState([])
  const [friends, setFriends]             = useState([])
  const [tags, setTags]                   = useState([])
  const [pendingDebts, setDebts]          = useState([])
  const [winnings, setWinnings]           = useState([])
  const [recentWinnings, setRecentWins]   = useState([])
  const [emis, setEmis]                   = useState([])
  const [loading, setLoading]             = useState(true)

  // Activity filter
  const [activityFilter, setActivityFilter] = useState('all') // 'all' | 'expense' | 'credit'
  const [showAllActivity, setShowAllActivity] = useState(false)

  // Modals
  const [showBalance, setShowBalance]   = useState(false)
  const [showTxn, setShowTxn]           = useState(false)
  const [showFriends, setShowFriends]   = useState(false)
  const [showAllDebts, setShowAllDebts] = useState(false)
  const [showTagMgr, setShowTagMgr]     = useState(false)
  const [showEmis, setShowEmis]         = useState(false)
  const [friendDetail, setFriendDetail] = useState(null)

  // Balance / Salary credit form
  const [balanceMode, setBalanceMode]   = useState('credit') // 'credit' | 'set'
  const [balanceInput, setBalanceInput] = useState('')
  const [creditLabel, setCreditLabel]   = useState('Salary credited')
  const [balanceErr, setBalanceErr]     = useState('')
  const [balanceSaving, setBalanceSaving] = useState(false)

  // Transaction form
  const [txn, setTxn] = useState({
    title: '', totalAmount: '', myAmount: '', category: 'Food', note: '',
    date: new Date().toISOString().slice(0, 10),
  })
  const [selectedTagIds, setSelectedTagIds] = useState([])
  const [splits, setSplits] = useState([])
  const [txnErr, setTxnErr] = useState('')
  const [txnLoading, setTxnLoading] = useState(false)

  // Friend form
  const [fname, setFname] = useState('')
  const [femail, setFemail] = useState('')
  const [fErr, setFErr] = useState('')

  // EMI form
  const [emiForm, setEmiForm] = useState({ title: '', amount: '', totalMonths: '' })
  const [emiErr, setEmiErr] = useState('')
  const [emiLoading, setEmiLoading] = useState('')

  // ── load ─────────────────────────────────────────────────
  const load = useCallback(async (overrideUser) => {
    const activeUser = overrideUser || user
    if (!activeUser) return
    setLoading(true)
    const [snap, b, t, f, tg, d, w, rw, e] = await Promise.all([
      getBankBalanceSnapshot(activeUser),
      getBudget(activeUser.id),
      getTransactions(activeUser.id),
      getFriends(activeUser.id),
      getTags(activeUser.id),
      getPendingDebts(activeUser.id),
      getWinnings(activeUser.id),
      getRecentWinnings(activeUser.id, 15),
      getEmis(activeUser.id),
    ])
    setBankSnap(snap)
    setLegacyBudget(b.data)
    setTxns(t.data)
    setFriends(f.data)
    setTags(tg.data)
    setDebts(d.data)
    setWinnings(w.data)
    setRecentWins(rw.data)
    setEmis(e.data)
    setLoading(false)
  }, [user])

  useEffect(() => { load() }, [load])

  // ── computed ──────────────────────────────────────────────
  const monthCreditsTotal = winnings.reduce((s, w) => s + Number(w.amount), 0)
  const monthSpendTotal = transactions.reduce((s, t) => {
    const myAmt = Number(t.my_amount)
    if (myAmt < 0) return s + myAmt
    return s + Number(t.total_amount)
  }, 0)
  const pendingTotal = pendingDebts.reduce((s, d) => s + Number(d.amount), 0)

  const emiPaidThisMonth = emis.reduce((s, emi) => {
    const paid = (emi.emi_payments || []).find(p => p.month === currentMonth && p.year === currentYear)
    return s + (paid ? Number(paid.amount) : 0)
  }, 0)
  const emiPaidCount = emis.filter(emi =>
    (emi.emi_payments || []).some(p => p.month === currentMonth && p.year === currentYear)
  ).length

  // Legacy monthly balance fallback (shown only until user sets bank balance once)
  const legacySalary = legacyBudget ? Number(legacyBudget.amount) : 0
  const legacyRemaining = legacySalary + monthCreditsTotal - monthSpendTotal

  const isBalanceReady = bankSnap.isConfigured
  const currentBalance = isBalanceReady ? bankSnap.currentBalance : null
  const netWithPending = isBalanceReady ? currentBalance + pendingTotal : null
  const lastSalaryCredit = recentWinnings[0] || null

  // Merged activity feed (this month's expenses, debt collections, and salary/income credits)
  const activityItems = useMemo(() => {
    const txnItems = transactions.map(t => ({
      kind: Number(t.my_amount) < 0 ? 'collection' : 'expense',
      id: `txn-${t.id}`,
      rawId: t.id,
      sortTime: new Date(t.created_at || t.date).getTime(),
      date: t.date,
      title: t.title,
      data: t,
    }))
    const creditItems = winnings.map(w => ({
      kind: 'income',
      id: `win-${w.id}`,
      rawId: w.id,
      sortTime: new Date(w.created_at).getTime(),
      date: w.created_at,
      title: w.title,
      data: w,
    }))
    return [...txnItems, ...creditItems].sort((a, b) => b.sortTime - a.sortTime)
  }, [transactions, winnings])

  const filteredActivity = useMemo(() => {
    if (activityFilter === 'expense') return activityItems.filter(i => i.kind === 'expense')
    if (activityFilter === 'credit') return activityItems.filter(i => i.kind === 'income' || i.kind === 'collection')
    return activityItems
  }, [activityItems, activityFilter])

  const getEmiProgress = (emi) => (emi.emi_payments || []).length
  const isEmiPaidThisMonth = (emi) =>
    (emi.emi_payments || []).some(p => p.month === currentMonth && p.year === currentYear)

  // ── open balance modal ────────────────────────────────────
  const openBalanceModal = (mode = 'credit') => {
    setBalanceErr('')
    setBalanceMode(mode)
    setCreditLabel('Salary credited')
    if (mode === 'set' && isBalanceReady) {
      setBalanceInput(String(Math.round(currentBalance * 100) / 100))
    } else {
      setBalanceInput('')
    }
    setShowBalance(true)
  }

  // ── save balance / credit salary ──────────────────────────
  const handleBalanceSubmit = async () => {
    setBalanceErr('')
    const val = parseFloat(balanceInput)
    if (balanceInput.trim() === '' || Number.isNaN(val)) {
      return setBalanceErr('Please enter a valid amount.')
    }

    setBalanceSaving(true)
    if (balanceMode === 'set') {
      if (val < 0) {
        setBalanceSaving(false)
        return setBalanceErr('Balance cannot be negative.')
      }
      const { data, error } = await setBankBalance(user.id, val)
      setBalanceSaving(false)
      if (error) return setBalanceErr(error.message)
      setShowBalance(false)
      setBalanceInput('')
      await load(data?.user)
    } else {
      if (val <= 0) {
        setBalanceSaving(false)
        return setBalanceErr('Enter an amount greater than ₹0.')
      }
      const label = creditLabel.trim() || 'Salary credited'
      const { error } = await addWinning(user.id, label, val)
      setBalanceSaving(false)
      if (error) return setBalanceErr(error.message)
      setShowBalance(false)
      setBalanceInput('')
      await load()
    }
  }

  // ── tags ──────────────────────────────────────────────────
  const handleCreateTag = async (name, color) => {
    const { data, error } = await createTag(user.id, name, color)
    if (!error && data) {
      setTags(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
      return data
    }
    return null
  }
  const handleDeleteTag = async (id) => {
    await deleteTag(id)
    setTags(prev => prev.filter(t => t.id !== id))
  }

  // ── transaction ───────────────────────────────────────────
  const resetTxn = () => {
    setTxn({
      title: '', totalAmount: '', myAmount: '', category: 'Food', note: '',
      date: new Date().toISOString().slice(0, 10),
    })
    setSplits([])
    setTxnErr('')
    setSelectedTagIds([])
  }

  const recomputeMyShare = (total, currentSplits) => {
    const splitSum = currentSplits.reduce((s, sp) => s + (parseFloat(sp.amount) || 0), 0)
    return String(Math.max(0, (parseFloat(total) || 0) - splitSum))
  }

  const handleTotalChange = (val) => {
    setTxn(f => ({ ...f, totalAmount: val, myAmount: recomputeMyShare(val, splits) }))
  }

  const addSplit = () => setSplits(s => [...s, { friendId: '', amount: '' }])

  const updateSplit = (i, key, val) => {
    const newSplits = splits.map((sp, idx) => (idx === i ? { ...sp, [key]: val } : sp))
    setSplits(newSplits)
    if (key === 'amount') {
      setTxn(f => ({ ...f, myAmount: recomputeMyShare(f.totalAmount, newSplits) }))
    }
  }

  const removeSplit = (i) => {
    const newSplits = splits.filter((_, idx) => idx !== i)
    setSplits(newSplits)
    setTxn(f => ({ ...f, myAmount: recomputeMyShare(f.totalAmount, newSplits) }))
  }

  const saveTxn = async () => {
    setTxnErr('')
    const total = parseFloat(txn.totalAmount)
    const mine = parseFloat(txn.myAmount)
    if (!txn.title.trim()) return setTxnErr('Please enter a title.')
    if (Number.isNaN(total) || total <= 0) return setTxnErr('Enter a valid total amount.')
    if (Number.isNaN(mine) || mine < 0) return setTxnErr('Your share is invalid.')
    if (mine > total) return setTxnErr("Your share can't exceed the total.")
    const splitSum = splits.reduce((s, sp) => s + (parseFloat(sp.amount) || 0), 0)
    if (splits.length > 0 && Math.abs(splitSum + mine - total) > 0.01) {
      return setTxnErr(`Shares don't match total (${fmt(mine)} + ${fmt(splitSum)} ≠ ${fmt(total)}).`)
    }
    setTxnLoading(true)
    const { data: saved, error } = await addTransaction(
      user.id,
      { ...txn, totalAmount: total, myAmount: mine, month: currentMonth, year: currentYear },
      selectedTagIds
    )
    if (error) {
      setTxnErr(error.message)
      setTxnLoading(false)
      return
    }
    const debtRows = splits
      .filter(sp => sp.friendId && parseFloat(sp.amount) > 0)
      .map(sp => ({
        user_id: user.id,
        transaction_id: saved.id,
        friend_id: sp.friendId,
        amount: parseFloat(sp.amount),
      }))
    if (debtRows.length) await addDebts(debtRows)
    setTxnLoading(false)
    setShowTxn(false)
    resetTxn()
    load()
  }

  // ── friends / debts ───────────────────────────────────────
  const saveFriend = async () => {
    setFErr('')
    if (!fname.trim()) return setFErr('Name is required.')
    const { data, error } = await addFriend(user.id, fname.trim(), femail.trim())
    if (error) return setFErr(error.message)
    setFriends(f => [...f, data].sort((a, b) => a.name.localeCompare(b.name)))
    setFname('')
    setFemail('')
  }

  const removeFriend = async (id) => {
    if (!window.confirm('Remove this friend?')) return
    await deleteFriend(id)
    setFriends(f => f.filter(fr => fr.id !== id))
  }

  const settle = async (id) => { await settleDebt(id); load() }
  const settleAll = async (friendId) => { await settleAllFriendDebts(user.id, friendId); load() }

  // ── credits delete ────────────────────────────────────────
  const removeWinning = async (id) => {
    if (!window.confirm('Delete this income entry? Your bank balance will be adjusted.')) return
    await deleteWinning(id)
    load()
  }

  // ── EMIs ──────────────────────────────────────────────────
  const saveEmi = async () => {
    setEmiErr('')
    if (!emiForm.title.trim()) return setEmiErr('Title is required.')
    if (!emiForm.amount || Number.isNaN(parseFloat(emiForm.amount)) || parseFloat(emiForm.amount) <= 0) {
      return setEmiErr('Enter a valid monthly amount.')
    }
    if (!emiForm.totalMonths || Number.isNaN(parseInt(emiForm.totalMonths, 10)) || parseInt(emiForm.totalMonths, 10) <= 0) {
      return setEmiErr('Enter valid number of months.')
    }
    const { error } = await addEmi(
      user.id,
      emiForm.title.trim(),
      parseFloat(emiForm.amount),
      parseInt(emiForm.totalMonths, 10)
    )
    if (error) return setEmiErr(error.message)
    setEmiForm({ title: '', amount: '', totalMonths: '' })
    setEmiErr('')
    load()
  }

  const toggleEmiPay = async (emi) => {
    setEmiLoading(emi.id)
    if (isEmiPaidThisMonth(emi)) await unpayEmi(emi.id)
    else await payEmi(user.id, emi.id, Number(emi.amount), emi.title)
    setEmiLoading('')
    load()
  }

  const removeEmi = async (id) => {
    if (!window.confirm('Remove this EMI plan?')) return
    await deleteEmi(id)
    load()
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  // ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-slate-900">
      {/* ── Sticky Header ── */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/75 safe-top">
        <div className="max-w-3xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-slate-900 text-[15px]">Spendly</span>
                <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {MONTHS[currentMonth - 1]} {currentYear}
                </span>
              </div>
            </div>
          </div>

          {/* Desktop nav actions */}
          <div className="hidden sm:flex items-center gap-1">
            {[
              { label: 'Tags', icon: Tag, onClick: () => setShowTagMgr(true) },
              { label: 'Friends', icon: Users, onClick: () => setShowFriends(true) },
              { label: 'Debts', icon: ArrowDownLeft, badge: pendingDebts.length, onClick: () => setShowAllDebts(true) },
              { label: 'EMIs', icon: CalendarClock, onClick: () => setShowEmis(true) },
              { label: 'Insights', icon: BarChart3, onClick: () => navigate('/analytics') },
            ].map(({ label, icon: Icon, badge, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className="relative inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 px-3 py-2 rounded-lg transition-colors"
              >
                <Icon size={15} strokeWidth={2} />
                <span>{label}</span>
                {badge > 0 && (
                  <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold inline-flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </button>
            ))}
            <div className="w-px h-5 bg-slate-200 mx-1.5" />
            <div
              title={displayName}
              className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center"
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Mobile compact header actions */}
          <div className="flex sm:hidden items-center gap-1">
            <button
              type="button"
              onClick={() => setShowTagMgr(true)}
              aria-label="Manage tags"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 active:bg-slate-100 transition-colors"
            >
              <Tag size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setShowFriends(true)}
              aria-label="Manage friends"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 active:bg-slate-100 transition-colors"
            >
              <Users size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 active:bg-slate-100 transition-colors"
            >
              <LogOut size={18} strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="max-w-3xl mx-auto px-4 pt-4 sm:pt-6 pb-28 sm:pb-12 space-y-4 sm:space-y-5">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-52 rounded-3xl bg-slate-200/70" />
            <div className="grid grid-cols-3 gap-2.5">
              <div className="h-20 rounded-2xl bg-slate-200/70" />
              <div className="h-20 rounded-2xl bg-slate-200/70" />
              <div className="h-20 rounded-2xl bg-slate-200/70" />
            </div>
            <div className="h-64 rounded-2xl bg-slate-200/70" />
          </div>
        ) : (
          <>
            {/* ── Bank Balance Hero Card (Obsidian Matte Card) ── */}
            <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-5 sm:p-6 shadow-elevated relative overflow-hidden">
              {/* Subtle metallic sheen */}
              <div
                className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 65%)' }}
              />

              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs font-medium">
                    <Wallet size={14} strokeWidth={2} />
                    <span>Bank balance</span>
                  </div>

                  {isBalanceReady ? (
                    <>
                      <p className={`text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-[1.1] mt-2 tabular-nums ${
                        currentBalance < 0 ? 'text-rose-300' : 'text-white'
                      }`}>
                        {fmt(currentBalance)}
                      </p>
                      <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1.5 flex-wrap">
                        <span>Carries across months</span>
                        {lastSalaryCredit && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-emerald-300/90 tabular-nums">
                              Last credit +{fmtCompact(lastSalaryCredit.amount)}
                            </span>
                          </>
                        )}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xl sm:text-2xl font-bold tracking-[-0.02em] mt-2 text-white">
                        Set your current bank balance
                      </p>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
                        Add your real balance once. Expenses reduce it and salary credits add to it automatically every month.
                      </p>
                    </>
                  )}
                </div>

                {/* Desktop Add Expense CTA */}
                <button
                  type="button"
                  onClick={() => { resetTxn(); setShowTxn(true) }}
                  className="hidden sm:inline-flex items-center gap-1.5 bg-white text-slate-900 hover:bg-slate-100 active:scale-[0.98] font-semibold text-xs px-3.5 py-2.5 rounded-xl transition-all shrink-0 shadow-sm"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  Add expense
                </button>
              </div>

              {/* Action buttons */}
              <div className="relative flex items-center gap-2.5 mt-5">
                {isBalanceReady ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openBalanceModal('credit')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-semibold text-sm sm:text-xs px-4 py-3 sm:py-2.5 rounded-xl transition-all"
                    >
                      <ArrowDownLeft size={16} strokeWidth={2.4} />
                      Credit salary
                    </button>
                    <button
                      type="button"
                      onClick={() => openBalanceModal('set')}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/15 active:scale-[0.98] border border-white/10 text-white font-semibold text-sm sm:text-xs px-4 py-3 sm:py-2.5 rounded-xl transition-all"
                    >
                      <SlidersHorizontal size={14} strokeWidth={2.2} />
                      Update balance
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setBalanceErr('')
                      setBalanceMode('set')
                      setBalanceInput(legacyRemaining > 0 ? String(Math.round(legacyRemaining * 100) / 100) : '')
                      setShowBalance(true)
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-semibold text-sm px-5 py-3 rounded-xl transition-all"
                  >
                    <Wallet size={16} strokeWidth={2.2} />
                    Enter bank balance
                  </button>
                )}
              </div>

              {/* Compact balance breakdown footer */}
              {isBalanceReady && (
                <div className="relative grid grid-cols-3 gap-2 pt-4 mt-5 border-t border-white/10">
                  <div>
                    <p className="text-[11px] text-slate-400">To collect</p>
                    <p className="text-sm font-semibold text-amber-300 tabular-nums mt-0.5 truncate">
                      {fmtCompact(pendingTotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">With pending</p>
                    <p className="text-sm font-semibold text-white tabular-nums mt-0.5 truncate">
                      {fmtCompact(netWithPending)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">EMIs / month</p>
                    <p className="text-sm font-semibold text-slate-200 tabular-nums mt-0.5 truncate">
                      {emis.length > 0
                        ? fmtCompact(emis.reduce((s, e) => s + Number(e.amount), 0))
                        : '—'}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* ── This Month Summary Strip ── */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-card">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-medium text-slate-500 truncate">{MONTHS[currentMonth - 1]} spent</p>
                  <ArrowUpRight size={13} className="text-slate-400 shrink-0 hidden sm:block" />
                </div>
                <p className="text-[15px] sm:text-lg font-bold text-slate-900 tabular-nums mt-1 truncate">
                  {fmtCompact(Math.max(monthSpendTotal, 0))}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openBalanceModal('credit')}
                className="text-left bg-white hover:bg-slate-50/70 active:scale-[0.985] border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-card transition-all"
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-medium text-slate-500 truncate">Credited</p>
                  <ArrowDownLeft size={13} className="text-emerald-600 shrink-0 hidden sm:block" />
                </div>
                <p className="text-[15px] sm:text-lg font-bold text-emerald-700 tabular-nums mt-1 truncate">
                  +{fmtCompact(monthCreditsTotal)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setShowEmis(true)}
                className="text-left bg-white hover:bg-slate-50/70 active:scale-[0.985] border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-card transition-all"
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-medium text-slate-500 truncate">EMIs paid</p>
                  <CalendarClock size={13} className="text-indigo-500 shrink-0 hidden sm:block" />
                </div>
                <p className="text-[15px] sm:text-lg font-bold text-slate-900 tabular-nums mt-1 truncate">
                  {emis.length > 0 ? `${emiPaidCount}/${emis.length}` : '—'}
                </p>
                {emiPaidThisMonth > 0 && (
                  <p className="text-[10px] text-slate-400 tabular-nums truncate">{fmtCompact(emiPaidThisMonth)}</p>
                )}
              </button>
            </section>

            {/* ── Pending Collections Card ── */}
            {pendingDebts.length > 0 && (
              <section className="bg-white border border-slate-200/80 rounded-2xl shadow-card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <h2 className="text-sm font-semibold text-slate-900">Pending collections</h2>
                    <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full tabular-nums">
                      {fmtCompact(pendingTotal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllDebts(true)}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    See all
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {pendingDebts.slice(0, 3).map(d => (
                    <div key={d.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 font-semibold text-xs flex items-center justify-center shrink-0">
                          {(d.friends?.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{d.friends?.name}</p>
                          <p className="text-xs text-slate-500 truncate">{d.transactions?.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-sm font-bold text-slate-900 tabular-nums">{fmtCompact(d.amount)}</span>
                        <button
                          type="button"
                          onClick={() => settle(d.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 active:scale-95 border border-emerald-200/70 px-2.5 py-1.5 rounded-lg transition-all"
                        >
                          <Check size={12} strokeWidth={2.6} />
                          Collect
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ── Running EMIs Card ── */}
            {emis.length > 0 && (
              <section className="bg-white border border-slate-200/80 rounded-2xl shadow-card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    <h2 className="text-sm font-semibold text-slate-900">Running EMIs</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEmis(true)}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    Manage
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {emis.map(emi => {
                    const paid = getEmiProgress(emi)
                    const paidNow = isEmiPaidThisMonth(emi)
                    const monthsLeft = Math.max(emi.total_months - paid, 0)
                    const pct = Math.min((paid / emi.total_months) * 100, 100)
                    return (
                      <div key={emi.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 truncate">{emi.title}</p>
                            <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                              {fmtCompact(emi.amount)}/mo
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2.5">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${paidNow ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                              {paid}/{emi.total_months}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleEmiPay(emi)}
                          disabled={emiLoading === emi.id || monthsLeft === 0}
                          className={`shrink-0 text-xs font-semibold px-3 py-2 rounded-xl transition-all active:scale-95 disabled:opacity-45 ${
                            paidNow
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {emiLoading === emi.id ? (
                            <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin inline-block" />
                          ) : paidNow ? (
                            'Paid'
                          ) : (
                            'Pay'
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ── Activity Feed ── */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-bold text-slate-900">Activity</h2>
                  <span className="text-xs font-medium text-slate-400">
                    {MONTHS_FULL[currentMonth - 1]}
                  </span>
                </div>

                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'expense', label: 'Expenses' },
                    { key: 'credit', label: 'Credits' },
                  ].map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActivityFilter(tab.key)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                        activityFilter === tab.key
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredActivity.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title={activityFilter === 'credit' ? 'No credits this month' : 'No activity yet'}
                  description={
                    activityFilter === 'credit'
                      ? 'Credit your salary or extra income to see it here.'
                      : 'Add your first expense to start tracking your spending.'
                  }
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        if (activityFilter === 'credit') openBalanceModal('credit')
                        else { resetTxn(); setShowTxn(true) }
                      }}
                      className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors"
                    >
                      <Plus size={14} strokeWidth={2.5} />
                      {activityFilter === 'credit' ? 'Credit salary' : 'Add expense'}
                    </button>
                  }
                />
              ) : (
                <div className="bg-white border border-slate-200/80 rounded-2xl shadow-card divide-y divide-slate-100 overflow-hidden">
                  {(showAllActivity ? filteredActivity : filteredActivity.slice(0, 15)).map(item => {
                    if (item.kind === 'income') {
                      const w = item.data
                      return (
                        <div key={item.id} className="px-4 py-3.5 flex items-center gap-3">
                          <TransactionIcon isCredit />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{w.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {new Date(w.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              {' · '}Bank credit
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-sm font-bold text-emerald-600 tabular-nums">
                              +{fmt(w.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeWinning(w.id)}
                              aria-label="Delete income entry"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      )
                    }

                    const t = item.data
                    const isCredit = item.kind === 'collection'
                    const isEmiTxn = !!t.emi_id
                    const unsettled = t.debts?.filter(d => !d.is_settled) || []
                    const debtSum = unsettled.reduce((s, d) => s + Number(d.amount), 0)
                    const txnTags = t.txn_tags || []
                    const displayAmt = isCredit ? Math.abs(Number(t.my_amount)) : Number(t.total_amount)
                    const isSplit = !isCredit && Number(t.total_amount) !== Number(t.my_amount)

                    return (
                      <div key={item.id} className="px-4 py-3.5 flex items-start gap-3">
                        <TransactionIcon category={t.category} isCredit={isCredit} isEmi={isEmiTxn} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-semibold text-slate-900 truncate">{t.title}</p>
                            {isCredit && (
                              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-full">
                                Collected
                              </span>
                            )}
                            {isEmiTxn && (
                              <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-1.5 py-0.5 rounded-full">
                                EMI
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                            <span>{new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                            {debtSum > 0 && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="text-amber-700 font-medium">
                                  {unsettled.map(d => d.friends?.name).join(', ')} owe{unsettled.length === 1 ? 's' : ''} {fmtCompact(debtSum)}
                                </span>
                              </>
                            )}
                            {t.note && !isCredit && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="truncate max-w-[160px]">{t.note}</span>
                              </>
                            )}
                          </div>
                          {txnTags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {txnTags.map(tag => <TagPill key={tag.id} tag={tag} small />)}
                            </div>
                          )}
                        </div>
                        <div className="flex items-start gap-1.5 shrink-0">
                          <div className="text-right">
                            <p className={`text-sm font-bold tabular-nums ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                              {isCredit ? '+' : '−'}{fmt(displayAmt)}
                            </p>
                            {isSplit && (
                              <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                                Share {fmtCompact(t.my_amount)}
                              </p>
                            )}
                          </div>
                          {!isEmiTxn && !isCredit && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${t.title}"?`)) {
                                  deleteTransaction(t.id).then(load)
                                }
                              }}
                              aria-label={`Delete ${t.title}`}
                              className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {filteredActivity.length > 15 && (
                <button
                  type="button"
                  onClick={() => setShowAllActivity(v => !v)}
                  className="w-full py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition-colors"
                >
                  {showAllActivity ? 'Show less' : `Show all ${filteredActivity.length} entries`}
                </button>
              )}
            </section>
          </>
        )}
      </main>

      {/* ── Mobile Bottom Navigation ── */}
      <MobileBottomNav
        active="home"
        pendingCount={pendingDebts.length}
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onDebts={() => setShowAllDebts(true)}
        onAdd={() => { resetTxn(); setShowTxn(true) }}
        onEmis={() => setShowEmis(true)}
        onAnalytics={() => navigate('/analytics')}
      />

      {/* ══ MODAL: Bank Balance & Salary Credit ══ */}
      <Modal
        open={showBalance}
        onClose={() => { setShowBalance(false); setBalanceInput(''); setBalanceErr('') }}
        title={balanceMode === 'credit' ? 'Credit salary / income' : 'Update bank balance'}
        subtitle={
          balanceMode === 'credit'
            ? 'Adds directly to your current bank balance'
            : 'Set your exact balance once — it persists every month'
        }
      >
        <div className="space-y-4">
          {/* Current snapshot */}
          {isBalanceReady && (
            <div className="rounded-2xl bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Current bank balance</p>
                <p className="text-xl font-bold tabular-nums mt-0.5">{fmt(currentBalance)}</p>
              </div>
              {bankSnap.updatedAt && (
                <span className="text-[11px] text-slate-400 text-right">
                  Synced<br />
                  {new Date(bankSnap.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              )}
            </div>
          )}

          {/* Mode tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => { setBalanceMode('credit'); setBalanceInput(''); setBalanceErr('') }}
              className={`py-2.5 rounded-lg text-xs font-semibold transition-all ${
                balanceMode === 'credit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Credit salary / income
            </button>
            <button
              type="button"
              onClick={() => {
                setBalanceMode('set')
                setBalanceErr('')
                setBalanceInput(isBalanceReady ? String(Math.round(currentBalance * 100) / 100) : '')
              }}
              className={`py-2.5 rounded-lg text-xs font-semibold transition-all ${
                balanceMode === 'set' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Set exact balance
            </button>
          </div>

          {balanceMode === 'credit' ? (
            <div className="space-y-3.5">
              {!isBalanceReady && (
                <div className="rounded-xl bg-amber-50 border border-amber-200/70 px-3.5 py-2.5 text-xs text-amber-800 flex items-start gap-2">
                  <Sparkles size={14} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>Tip: Set your current bank balance first so your total reflects what's actually in your account.</span>
                </div>
              )}

              <div>
                <label className={labelCls}>Description</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {CREDIT_PRESETS.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setCreditLabel(p)}
                      className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                        creditLabel === p
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <input
                  className={inputCls}
                  type="text"
                  placeholder="e.g. December Salary"
                  value={creditLabel}
                  onChange={e => setCreditLabel(e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Amount credited (₹)</label>
                <input
                  className={`${inputCls} text-lg font-semibold tabular-nums`}
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={balanceInput}
                  onChange={e => { setBalanceInput(e.target.value); setBalanceErr('') }}
                  onKeyDown={e => { if (e.key === 'Enter') handleBalanceSubmit() }}
                  autoFocus
                />
              </div>

              {isBalanceReady && balanceInput && !Number.isNaN(parseFloat(balanceInput)) && parseFloat(balanceInput) > 0 && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-emerald-800 font-medium">New bank balance</span>
                  <span className="text-emerald-700 font-bold text-sm tabular-nums">
                    {fmt(currentBalance + parseFloat(balanceInput))}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              <p className="text-xs text-slate-500 leading-relaxed">
                Enter the exact balance currently shown in your bank app. Spendly remembers it across months and automatically subtracts future expenses and adds salary credits.
              </p>

              <div>
                <label className={labelCls}>Current bank balance (₹)</label>
                <input
                  className={`${inputCls} text-lg font-semibold tabular-nums`}
                  type="number"
                  inputMode="decimal"
                  placeholder="e.g. 42500"
                  value={balanceInput}
                  onChange={e => { setBalanceInput(e.target.value); setBalanceErr('') }}
                  onKeyDown={e => { if (e.key === 'Enter') handleBalanceSubmit() }}
                  autoFocus
                />
              </div>

              {!isBalanceReady && legacyRemaining > 0 && (
                <button
                  type="button"
                  onClick={() => setBalanceInput(String(Math.round(legacyRemaining * 100) / 100))}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Use previous remaining balance ({fmt(legacyRemaining)})
                </button>
              )}
            </div>
          )}

          {balanceErr && (
            <div className="rounded-xl bg-red-50 border border-red-200/80 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {balanceErr}
            </div>
          )}

          <button
            type="button"
            onClick={handleBalanceSubmit}
            disabled={balanceSaving || balanceInput.trim() === ''}
            className={btnPrimaryCls}
          >
            {balanceSaving && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {balanceMode === 'credit'
              ? `Add ${balanceInput && !Number.isNaN(parseFloat(balanceInput)) ? fmt(Math.max(parseFloat(balanceInput), 0)) : '₹0.00'} to balance`
              : 'Save bank balance'}
          </button>

          {/* Recent credits history (across months!) */}
          {recentWinnings.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <p className={labelCls}>Recent salary & credits</p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/70 overflow-hidden max-h-48 overflow-y-auto">
                {recentWinnings.map(w => (
                  <div key={w.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{w.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(w.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold text-emerald-600 tabular-nums">+{fmt(w.amount)}</span>
                      <button
                        type="button"
                        onClick={() => removeWinning(w.id)}
                        aria-label="Delete credit"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* ══ MODAL: Add Expense ══ */}
      <Modal open={showTxn} onClose={() => { setShowTxn(false); resetTxn() }} title="Add expense">
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Title *</label>
            <input
              className={inputCls}
              type="text"
              placeholder="e.g. Lunch, Uber, Groceries"
              value={txn.title}
              onChange={e => setTxn(f => ({ ...f, title: e.target.value }))}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Total amount (₹) *</label>
              <input
                className={`${inputCls} font-semibold tabular-nums`}
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={txn.totalAmount}
                onChange={e => handleTotalChange(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Date</label>
              <input
                className={inputCls}
                type="date"
                value={txn.date}
                onChange={e => setTxn(f => ({ ...f, date: e.target.value }))}
              />
            </div>
          </div>

          {/* Category pills */}
          <div>
            <label className={labelCls}>Category</label>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTxn(f => ({ ...f, category: cat }))}
                  className={`shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                    txn.category === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className={labelCls}>Tags</label>
            <TagSelector
              allTags={tags}
              selectedIds={selectedTagIds}
              onChange={setSelectedTagIds}
              onCreateTag={handleCreateTag}
            />
          </div>

          {/* Split with Friends */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <p className={`${labelCls} mb-0`}>Split with friends</p>
              {friends.length > 0 ? (
                <button
                  type="button"
                  onClick={addSplit}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 bg-white border border-slate-200 hover:border-slate-400 px-2.5 py-1.5 rounded-lg transition-colors"
                >
                  <Plus size={12} strokeWidth={2.5} />
                  Add person
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { setShowTxn(false); setShowFriends(true) }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Add friends first →
                </button>
              )}
            </div>

            {splits.map((sp, i) => (
              <div key={i} className="flex items-center gap-2">
                <FriendSelect
                  friends={friends}
                  value={sp.friendId}
                  onChange={val => updateSplit(i, 'friendId', val)}
                  placeholder="Select friend"
                />
                <input
                  className="w-24 shrink-0 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-900 tabular-nums outline-none focus:border-slate-900"
                  type="number"
                  inputMode="decimal"
                  placeholder="₹"
                  value={sp.amount}
                  onChange={e => updateSplit(i, 'amount', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeSplit(i)}
                  aria-label="Remove split"
                  className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            ))}

            {splits.length > 0 && (
              <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-600">Your share (auto)</span>
                <input
                  className="w-28 bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 text-right tabular-nums outline-none focus:border-slate-900"
                  type="number"
                  inputMode="decimal"
                  value={txn.myAmount}
                  onChange={e => setTxn(f => ({ ...f, myAmount: e.target.value }))}
                />
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Note (optional)</label>
            <input
              className={inputCls}
              type="text"
              placeholder="Add any details…"
              value={txn.note}
              onChange={e => setTxn(f => ({ ...f, note: e.target.value }))}
            />
          </div>

          {txnErr && (
            <div className="rounded-xl bg-red-50 border border-red-200/80 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {txnErr}
            </div>
          )}

          {txn.totalAmount && !Number.isNaN(parseFloat(txn.totalAmount)) && parseFloat(txn.totalAmount) > 0 && (
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Deducted from bank</span>
                <span className="font-semibold text-slate-900 tabular-nums">{fmt(txn.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Your share</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {fmt(txn.myAmount || txn.totalAmount)}
                </span>
              </div>
              {splits.filter(s => s.amount && s.friendId).map((sp, i) => {
                const fr = friends.find(f => f.id === sp.friendId)
                return (
                  <div key={i} className="flex justify-between text-amber-700">
                    <span>{fr?.name || 'Friend'} owes you</span>
                    <span className="font-semibold tabular-nums">{fmt(sp.amount)}</span>
                  </div>
                )
              })}
            </div>
          )}

          <button type="button" onClick={saveTxn} disabled={txnLoading} className={btnPrimaryCls}>
            {txnLoading && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            Save expense
          </button>
        </div>
      </Modal>

      {/* ══ MODAL: Tags ══ */}
      <Modal open={showTagMgr} onClose={() => setShowTagMgr(false)} title="Manage tags" subtitle="Organize and analyze your spending">
        <div className="space-y-4">
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags.map(t => <TagPill key={t.id} tag={t} onRemove={handleDeleteTag} />)}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No tags yet. Create your first tag below.</p>
          )}
          <div className="pt-3 border-t border-slate-100">
            <p className={labelCls}>Create new tag</p>
            <TagSelector allTags={tags} selectedIds={[]} onChange={() => {}} onCreateTag={handleCreateTag} />
          </div>
        </div>
      </Modal>

      {/* ══ MODAL: Friends ══ */}
      <Modal open={showFriends} onClose={() => setShowFriends(false)} title="Friends" subtitle="Add friends to split bills with">
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
            <input
              className={`${inputCls} bg-white`}
              placeholder="Friend's name *"
              value={fname}
              onChange={e => { setFname(e.target.value); setFErr('') }}
              onKeyDown={e => { if (e.key === 'Enter') saveFriend() }}
            />
            <input
              className={`${inputCls} bg-white`}
              placeholder="Email (optional)"
              type="email"
              inputMode="email"
              value={femail}
              onChange={e => setFemail(e.target.value)}
            />
            {fErr && <p className="text-xs text-red-600 font-medium">{fErr}</p>}
            <button type="button" onClick={saveFriend} className={btnPrimaryCls}>
              <Plus size={15} strokeWidth={2.4} />
              Add friend
            </button>
          </div>

          {friends.length === 0 ? (
            <EmptyState icon={Users} title="No friends yet" description="Add someone above to start splitting bills." />
          ) : (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden bg-white">
              {friends.map(f => {
                const owed = pendingDebts.filter(d => d.friend_id === f.id).reduce((s, d) => s + Number(d.amount), 0)
                return (
                  <div key={f.id} className="px-3.5 py-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center shrink-0">
                        {f.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{f.name}</p>
                        {owed > 0 ? (
                          <p className="text-xs font-medium text-amber-700 tabular-nums">Owes {fmt(owed)}</p>
                        ) : f.email ? (
                          <p className="text-xs text-slate-400 truncate">{f.email}</p>
                        ) : (
                          <p className="text-xs text-slate-400">Settled up</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setShowFriends(false); setFriendDetail(f) }}
                        className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        History
                      </button>
                      {owed > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Collect all ${fmt(owed)} from ${f.name}?`)) return
                            await settleAll(f.id)
                          }}
                          className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          Collect
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFriend(f.id)}
                        aria-label={`Remove ${f.name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* ══ MODAL: All Pending Debts ══ */}
      <Modal
        open={showAllDebts}
        onClose={() => setShowAllDebts(false)}
        title="Pending debts"
        subtitle={pendingDebts.length > 0 ? `${pendingDebts.length} pending · ${fmt(pendingTotal)} total` : 'Everyone is settled up'}
      >
        {pendingDebts.length === 0 ? (
          <EmptyState icon={CheckCheck} title="All settled up" description="Nobody owes you money right now." />
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden bg-white">
            {pendingDebts.map(d => {
              const txnTags = d.txn_tags || []
              return (
                <div key={d.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{d.friends?.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{d.transactions?.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {d.transactions?.date && new Date(d.transactions.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                    {txnTags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {txnTags.map(t => <TagPill key={t.id} tag={t} small />)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">{fmt(d.amount)}</span>
                    <button
                      type="button"
                      onClick={() => settle(d.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 px-2.5 py-1.5 rounded-lg transition-colors"
                    >
                      <Check size={12} strokeWidth={2.6} />
                      Collect
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Modal>

      {/* ══ MODAL: Friend Detail ══ */}
      <FriendDetailModal
        friend={friendDetail}
        open={!!friendDetail}
        onClose={() => { setFriendDetail(null); load() }}
        onSettle={settle}
        onSettleAll={settleAll}
        userId={user?.id}
      />

      {/* ══ MODAL: EMIs ══ */}
      <Modal open={showEmis} onClose={() => setShowEmis(false)} title="Running EMIs" subtitle="Track monthly installments">
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-3">
            <p className={`${labelCls} mb-0`}>Add new EMI</p>
            <input
              className={`${inputCls} bg-white`}
              placeholder="e.g. Phone EMI, Laptop, Bike loan"
              value={emiForm.title}
              onChange={e => setEmiForm(f => ({ ...f, title: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>Monthly (₹)</label>
                <input
                  className={`${inputCls} bg-white tabular-nums`}
                  type="number"
                  inputMode="decimal"
                  placeholder="2500"
                  value={emiForm.amount}
                  onChange={e => setEmiForm(f => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div>
                <label className={labelCls}>Months</label>
                <input
                  className={`${inputCls} bg-white tabular-nums`}
                  type="number"
                  inputMode="numeric"
                  placeholder="12"
                  value={emiForm.totalMonths}
                  onChange={e => setEmiForm(f => ({ ...f, totalMonths: e.target.value }))}
                />
              </div>
            </div>
            {emiErr && <p className="text-xs text-red-600 font-medium">{emiErr}</p>}
            <button type="button" onClick={saveEmi} className={btnPrimaryCls}>
              <Plus size={15} strokeWidth={2.4} />
              Add EMI
            </button>
          </div>

          {emis.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No active EMIs" description="Add any monthly installment to track payments automatically." />
          ) : (
            <div className="space-y-3">
              {emis.map(emi => {
                const paid = getEmiProgress(emi)
                const paidNow = isEmiPaidThisMonth(emi)
                const remainingMonths = Math.max(emi.total_months - paid, 0)
                const totalLeft = remainingMonths * Number(emi.amount)
                const pct = Math.min((paid / emi.total_months) * 100, 100)
                const payments = emi.emi_payments || []
                return (
                  <div key={emi.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{emi.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {fmt(emi.amount)}/mo · {emi.total_months} months
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEmi(emi.id)}
                        aria-label={`Delete ${emi.title}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
                        <span>{paid} of {emi.total_months} paid</span>
                        <span className="font-medium text-slate-700">
                          {remainingMonths > 0 ? `${fmt(totalLeft)} remaining` : 'Completed'}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${paidNow ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {payments.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1 max-h-24 overflow-y-auto">
                        {[...payments]
                          .sort((a, b) => b.year - a.year || b.month - a.month)
                          .map(p => (
                            <div key={p.id} className="flex justify-between text-xs text-slate-500">
                              <span>{MONTHS[p.month - 1]} {p.year}</span>
                              <span className="text-emerald-700 font-medium tabular-nums">{fmt(p.amount)} paid</span>
                            </div>
                          ))}
                      </div>
                    )}

                    {remainingMonths > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleEmiPay(emi)}
                        disabled={emiLoading === emi.id}
                        className={`w-full py-2.5 text-xs font-semibold rounded-xl transition-all active:scale-[0.985] disabled:opacity-45 flex items-center justify-center gap-1.5 ${
                          paidNow
                            ? 'bg-emerald-50 border border-emerald-200/80 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {emiLoading === emi.id ? (
                          <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                        ) : paidNow ? (
                          <>
                            <Check size={14} strokeWidth={2.5} />
                            {MONTHS[currentMonth - 1]} paid — tap to undo
                          </>
                        ) : (
                          `Mark ${MONTHS[currentMonth - 1]} paid (${fmt(emi.amount)})`
                        )}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
