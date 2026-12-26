import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft, ShieldCheck, Split, CalendarClock, Wallet } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BrandMark, inputCls, labelCls, btnPrimaryCls } from '../components/ui'

const AuthPage = () => {
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'forgot'
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      if (mode === 'login') {
        const { error } = await signIn(formData.email, formData.password)
        if (error) throw error
        navigate('/dashboard')
      } else if (mode === 'signup') {
        if (formData.password !== formData.confirmPassword) throw new Error('Passwords do not match')
        if (formData.password.length < 6) throw new Error('Password must be at least 6 characters')
        const { error } = await signUp(formData.email, formData.password, formData.fullName)
        if (error) throw error
        setMessage('Account created! Check your email or sign in now.')
      } else {
        const { error } = await resetPassword(formData.email)
        if (error) throw error
        setMessage('Password reset link sent to your email.')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setLoading(true)
    const { error } = await signInWithGoogle()
    if (error) { setError(error.message); setLoading(false) }
  }

  const switchMode = (m) => { setMode(m); setError(''); setMessage('') }

  return (
    <div className="min-h-dvh flex bg-[#F5F6F8] text-slate-900">
      {/* Desktop brand panel */}
      <aside className="hidden lg:flex flex-col justify-between w-[48%] max-w-[600px] bg-slate-900 text-white p-12 xl:p-14 relative overflow-hidden">
        {/* Subtle hairline grid texture */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-slate-900 flex items-center justify-center font-bold text-lg shadow-sm">
            ₹
          </div>
          <span className="text-lg font-bold tracking-tight">Spendly</span>
        </div>

        <div className="relative z-10 space-y-6">
          <div>
            <h1 className="text-4xl xl:text-[44px] font-bold tracking-[-0.03em] leading-[1.12] text-white">
              Your bank balance,
              <br />
              clearly tracked.
            </h1>
            <p className="text-slate-400 text-[15px] leading-relaxed mt-4 max-w-sm">
              Keep your real bank balance up to date, log salary credits in one tap, split bills with friends, and stay ahead of EMIs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 max-w-sm">
            {[
              { icon: Wallet, title: 'Live bank balance', desc: 'Carries across months automatically' },
              { icon: Split, title: 'Effortless bill splits', desc: 'Track who owes you and settle in one tap' },
              { icon: CalendarClock, title: 'EMI tracking', desc: 'Log monthly installments without missing a beat' },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.07] px-4 py-3.5"
              >
                <div className="w-9 h-9 rounded-xl bg-white/[0.08] text-white flex items-center justify-center shrink-0">
                  <Icon size={17} strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={15} className="text-slate-300" />
          <span>Private by default. Built for iPhone, Android & desktop.</span>
        </div>
      </aside>

      {/* Right auth form */}
      <main className="flex-1 flex items-center justify-center px-5 py-10 safe-top safe-bottom">
        <div className="w-full max-w-[400px]">
          {/* Mobile brand */}
          <div className="flex items-center justify-center gap-2.5 mb-8 lg:hidden">
            <BrandMark size="md" />
            <span className="text-xl font-bold tracking-tight text-slate-900">Spendly</span>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 sm:p-8">
            {mode !== 'forgot' ? (
              <>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-6">
                  {[['login', 'Sign in'], ['signup', 'Create account']].map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => switchMode(m)}
                      className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                        mode === m
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mb-6">
                  <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
                    {mode === 'login' ? 'Welcome back' : 'Get started'}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    {mode === 'login'
                      ? 'Sign in to view your balance and expenses.'
                      : 'Create your account in a few seconds.'}
                  </p>
                </div>
              </>
            ) : (
              <div className="mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-5 transition-colors"
                >
                  <ArrowLeft size={16} />
                  Back to sign in
                </button>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">Reset password</h2>
                <p className="text-sm text-slate-500 mt-1">We'll email you a link to set a new password.</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className={labelCls}>Full name</label>
                  <input
                    type="text"
                    name="fullName"
                    placeholder="Yash Kumar"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    autoComplete="name"
                    className={inputCls}
                  />
                </div>
              )}

              <div>
                <label className={labelCls}>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  inputMode="email"
                  className={inputCls}
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className={`${labelCls} mb-0`}>Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className={`${inputCls} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(p => !p)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                    >
                      {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label className={labelCls}>Confirm password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200/80 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2.5 text-sm text-emerald-700 font-medium">
                  {message}
                </div>
              )}

              <button type="submit" disabled={loading} className={`${btnPrimaryCls} mt-2`}>
                {loading && (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                {mode === 'login' && 'Sign in'}
                {mode === 'signup' && 'Create account'}
                {mode === 'forgot' && 'Send reset link'}
              </button>
            </form>

            {mode !== 'forgot' && (
              <>
                <div className="flex items-center gap-3 my-5">
                  <div className="flex-1 h-px bg-slate-200" />
                  <span className="text-xs font-medium text-slate-400">or</span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={loading}
                  className="w-full py-3 bg-white hover:bg-slate-50 active:scale-[0.985] border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continue with Google
                </button>
              </>
            )}
          </div>

          <p className="text-center text-xs text-slate-400 mt-5">
            Personal finance tracking made simple.
          </p>
        </div>
      </main>
    </div>
  )
}

export default AuthPage
