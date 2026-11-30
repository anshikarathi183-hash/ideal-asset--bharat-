import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, register, registerInstitution } = useAuth()

  const [mode, setMode] = useState('login')
  const [accountType, setAccountType] = useState('user')
  const [showPass, setShowPass] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [institutionName, setInstitutionName] = useState('')
  const [city, setCity] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isLogin = mode === 'login'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email/phone and password.')
      return
    }

    setSubmitting(true)
    try {
      let data
      if (isLogin) {
        data = await login({ identifier: email.trim(), password })
      } else if (accountType === 'institution') {
        if (!institutionName.trim() || !city.trim()) {
          setError('Please enter your institution name and city.')
          setSubmitting(false)
          return
        }
        data = await registerInstitution({
          ownerName: name.trim() || institutionName.trim(),
          name: institutionName.trim(),
          email: email.trim(),
          password,
          city: city.trim(),
        })
      } else {
        data = await register({
          name: name.trim() || 'Ideal Asset User',
          identifier: email.trim(),
          password,
          role: 'user',
        })
      }

      const redirectTo = location.state?.from
      if (redirectTo) {
        navigate(redirectTo, { state: location.state })
      } else if (data?.user?.role === 'institution') {
        navigate('/dashboard')
      } else {
        navigate('/home')
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-[#f8f9ff] flex flex-col">
      <div className="px-5 pt-16 pb-8 flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col gap-2 pt-4">
          <h1 className="font-display font-bold text-2xl text-[#0A2A6B]">
            {isLogin ? 'Welcome back.' : 'Create an account.'}
          </h1>
          <p className="text-[#584236] text-[16px]">
            {isLogin ? 'Sign in to manage your assets securely.' : 'Join the trusted network to manage assets.'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white shadow-md rounded-2xl p-5 flex flex-col gap-6">
          {/* Toggle */}
          <div className="relative flex bg-[#e4efff] rounded-full p-1">
            <div
              className="absolute inset-y-1 w-[calc(50%-4px)] bg-white rounded-full shadow-sm transition-all duration-300 ease-out"
              style={{ left: isLogin ? '4px' : '50%' }}
            />
            <button
              type="button"
              className={`flex-1 py-2 text-[12px] font-semibold tracking-wide relative z-10 transition-colors ${isLogin ? 'text-[#0f1c2a]' : 'text-[#584236]'}`}
              onClick={() => { setMode('login'); setError('') }}
            >
              Log In
            </button>
            <button
              type="button"
              className={`flex-1 py-2 text-[12px] font-semibold tracking-wide relative z-10 transition-colors ${!isLogin ? 'text-[#0f1c2a]' : 'text-[#584236]'}`}
              onClick={() => { setMode('signup'); setError('') }}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-[13px] px-3 py-2.5 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType('user')}
                    className={`flex-1 py-2 rounded-lg text-[12px] font-semibold border transition-colors ${accountType === 'user'
                        ? 'bg-[#0A2A6B] text-white border-[#0A2A6B]'
                        : 'bg-white text-[#584236] border-[#e0c0b0]/60'
                      }`}
                  >
                    Individual / Org User
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('institution')}
                    className={`flex-1 py-2 rounded-lg text-[12px] font-semibold border transition-colors ${accountType === 'institution'
                        ? 'bg-[#0A2A6B] text-white border-[#0A2A6B]'
                        : 'bg-white text-[#584236] border-[#e0c0b0]/60'
                      }`}
                  >
                    Institution Host
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-semibold text-[#584236] tracking-wide">Full Name</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c7164] text-[20px]">badge</span>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full bg-white outline-none py-3 pl-10 pr-4 rounded-lg border border-[#e0c0b0]/50 focus:border-[#f97302] focus:ring-1 focus:ring-[#f97302] text-[16px] text-[#0f1c2a] placeholder:text-[#8c7164] transition-all"
                    />
                  </div>
                </div>

                {accountType === 'institution' && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-semibold text-[#584236] tracking-wide">Institution Name</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c7164] text-[20px]">apartment</span>
                        <input
                          type="text"
                          value={institutionName}
                          onChange={e => setInstitutionName(e.target.value)}
                          placeholder="e.g., Delhi Public Library"
                          className="w-full bg-white outline-none py-3 pl-10 pr-4 rounded-lg border border-[#e0c0b0]/50 focus:border-[#f97302] focus:ring-1 focus:ring-[#f97302] text-[16px] text-[#0f1c2a] placeholder:text-[#8c7164] transition-all"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-semibold text-[#584236] tracking-wide">City</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c7164] text-[20px]">location_on</span>
                        <input
                          type="text"
                          value={city}
                          onChange={e => setCity(e.target.value)}
                          placeholder="e.g., Gurgaon"
                          className="w-full bg-white outline-none py-3 pl-10 pr-4 rounded-lg border border-[#e0c0b0]/50 focus:border-[#f97302] focus:ring-1 focus:ring-[#f97302] text-[16px] text-[#0f1c2a] placeholder:text-[#8c7164] transition-all"
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold text-[#584236] tracking-wide">
                {accountType === 'institution' && !isLogin ? 'Institution Email' : 'Email or Phone Number'}
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c7164] text-[20px]">person</span>
                <input
                  type="text"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your details"
                  className="w-full bg-white outline-none py-3 pl-10 pr-4 rounded-lg border border-[#e0c0b0]/50 focus:border-[#f97302] focus:ring-1 focus:ring-[#f97302] text-[16px] text-[#0f1c2a] placeholder:text-[#8c7164] transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold text-[#584236] tracking-wide">Password</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8c7164] text-[20px]">lock</span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={isLogin ? 'Enter your password' : 'Minimum 6 characters'}
                  className="w-full bg-white outline-none py-3 pl-10 pr-10 rounded-lg border border-[#e0c0b0]/50 focus:border-[#f97302] focus:ring-1 focus:ring-[#f97302] text-[16px] text-[#0f1c2a] transition-all"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2">
                  <span className="material-symbols-outlined text-[#8c7164] text-[20px]">{showPass ? 'visibility' : 'visibility_off'}</span>
                </button>
              </div>
              {isLogin && (
                <div className="flex justify-end">
                  <button type="button" className="text-[12px] font-semibold text-[#0A2A6B]">Forgot password?</button>
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="flex flex-col gap-3 mt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#f97302] disabled:opacity-60 text-white py-3 rounded-full text-[18px] font-bold shadow-[0_4px_20px_rgba(249,115,2,0.25)] active:scale-[0.98] transition-transform cursor-pointer"
              >
                {submitting ? 'Please wait...' : isLogin ? 'Continue' : 'Create Account'}
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-[#e0c0b0]/40"></div>
                <span className="flex-shrink-0 mx-4 text-[12px] text-[#8c7164] font-semibold tracking-wide">OR</span>
                <div className="flex-grow border-t border-[#e0c0b0]/40"></div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="w-full bg-white flex items-center justify-center gap-3 py-3 rounded-full border border-[#e0c0b0]/40 active:bg-[#e4efff] transition-colors cursor-pointer"
              >
                <span className="text-[16px] text-[#0f1c2a] font-medium">Browse Spaces as Guest</span>
              </button>
            </div>
          </form>
        </div>

        {/* Security note */}
        <div className="flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-[#8c7164] text-[16px]">verified_user</span>
          <p className="text-[12px] text-[#8c7164] font-semibold tracking-wide">Institutional-grade security active</p>
        </div>
      </div>
    </div>
  )
}
