"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion, AnimatePresence } from "motion/react"
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowLeft, Sparkles, RefreshCw } from "lucide-react"
import { toast } from "sonner"

export default function AdminLoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<"credentials" | "2fa">("credentials")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [otpCode, setOtpCode] = useState("")
  const [maskedEmail, setMaskedEmail] = useState("")
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim() || !password) {
      toast.error("Please enter both username and password.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Invalid credentials")
        return
      }
      setMaskedEmail(data.maskedEmail)
      setDevOtpHint(data.devOtp || null)
      setStep("2fa")
      toast.success(`2FA code sent to ${data.maskedEmail}`)
    } catch {
      toast.error("Network error. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify2fa(e: React.FormEvent) {
    e.preventDefault()
    if (otpCode.trim().length !== 6) {
      toast.error("Please enter the 6-digit verification code.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/admin/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Invalid verification code")
        return
      }
      toast.success("Welcome back to Coralis Atelier!")
      router.push("/admin")
      router.refresh()
    } catch {
      toast.error("Verification failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleResendCode() {
    setResending(true)
    try {
      const res = await fetch("/api/admin/auth/resend-2fa", { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not resend code")
        return
      }
      setDevOtpHint(data.devOtp || null)
      toast.success(`Fresh 2FA code sent to ${data.maskedEmail}`)
    } catch {
      toast.error("Failed to resend code.")
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-gradient-to-br from-[#f0fbfc] via-[#fdf7f5] to-[#e9f5f5] overflow-hidden">
      {/* Ambient Ocean Orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-teal-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-rose-200/30 blur-3xl" />

      <div className="w-full max-w-md relative z-10">
        <Link
          href="/store"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#2E3F3C]/70 hover:text-[#2E3F3C] mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Storefront
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="bg-white/80 backdrop-blur-xl border border-white/70 shadow-2xl shadow-teal-900/5 rounded-3xl p-7 sm:p-9"
        >
          <div className="text-center mb-7">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#A66F6F] font-medium mb-1">
              Coralis By KM
            </p>
            <h1 className="font-seasons text-3xl sm:text-4xl text-[#1E2D30]">
              Atelier Admin
            </h1>
            <p className="text-xs text-slate-500 mt-2">
              {step === "credentials"
                ? "Sign in to manage resort-wear inventory & orders"
                : `Enter the 6-digit code sent to ${maskedEmail}`}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {step === "credentials" ? (
              <motion.form
                key="credentials"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                onSubmit={handleCredentialsSubmit}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Username or Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="coralis_admin"
                      autoComplete="username"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#A66F6F]/30 focus:border-[#A66F6F] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoComplete="current-password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#A66F6F]/30 focus:border-[#A66F6F] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.2em] font-medium transition-all duration-300 disabled:opacity-60 shadow-lg shadow-slate-900/10"
                >
                  {loading ? "Sending 2FA Code..." : "Continue with Email 2FA"}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="2fa"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                onSubmit={handleVerify2fa}
                className="space-y-4"
              >
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-teal-50/80 border border-teal-100 text-xs text-teal-900">
                  <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>
                    Two-factor verification is active. Check <strong>{maskedEmail}</strong> for your 6-digit code.
                  </span>
                </div>

                {devOtpHint && (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      Local Dev 2FA Code:
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpCode(devOtpHint)}
                      className="font-mono font-bold tracking-widest bg-white px-2.5 py-1 rounded-md border border-amber-300 hover:bg-amber-100 transition-colors"
                    >
                      {devOtpHint}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    autoFocus
                    className="w-full text-center tracking-[0.5em] font-mono text-2xl py-3.5 rounded-xl bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#A66F6F]/30 focus:border-[#A66F6F] transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-3.5 rounded-full bg-[#1E2D30] hover:bg-[#A66F6F] text-white text-xs uppercase tracking-[0.2em] font-medium transition-all duration-300 disabled:opacity-60 shadow-lg shadow-slate-900/10"
                >
                  {loading ? "Verifying..." : "Verify & Enter Dashboard"}
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials")
                      setOtpCode("")
                      setDevOtpHint(null)
                    }}
                    className="text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    ← Use different account
                  </button>
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resending}
                    className="inline-flex items-center gap-1 text-[#A66F6F] hover:text-[#8c5858] font-medium disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${resending ? "animate-spin" : ""}`} />
                    {resending ? "Resending..." : "Resend code"}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  )
}
