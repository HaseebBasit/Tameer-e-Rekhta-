"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Shield,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
  Smartphone,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function PortalLoginPage() {
  const router = useRouter();
  const {
    user,
    login,
    verifyMfa,
    changeInitialPassword,
    loading,
    error,
    clearError,
    getDashboardRoute,
  } = useAuth();

  // Multi-Stage State
  const [stage, setStage] = useState<"credentials" | "mfa" | "change_password">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // MFA State
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [isRecoveryCode, setIsRecoveryCode] = useState(false);

  // Password Change State
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Feedback State
  const [localError, setLocalError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // If already authenticated, redirect to appropriate role dashboard
  useEffect(() => {
    if (user && !loading) {
      const targetRoute = getDashboardRoute(user.role);
      router.push(targetRoute);
    }
  }, [user, loading, router, getDashboardRoute]);

  // Stage 1: Primary Credentials Submission
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessNotice(null);
    clearError();

    if (!email.trim() || !password) {
      setLocalError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);

    if (result.requireMfa && result.mfaToken) {
      setMfaToken(result.mfaToken);
      setStage("mfa");
      setTotpCode("");
      setLocalError(null);
      return;
    }

    if (result.success && result.user) {
      const targetRoute = getDashboardRoute(result.user.role);
      router.push(targetRoute);
    } else if (result.error) {
      setLocalError(result.error);
    }
  };

  // Stage 2: Multi-Factor Authentication Submission (TOTP / Recovery Code)
  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessNotice(null);
    clearError();

    if (!totpCode.trim() || !mfaToken) {
      setLocalError(
        isRecoveryCode
          ? "Please enter your backup recovery code."
          : "Please enter the 6-digit verification code from your authenticator app."
      );
      return;
    }

    setSubmitting(true);
    const result = await verifyMfa(
      mfaToken,
      isRecoveryCode ? undefined : totpCode.trim(),
      isRecoveryCode ? totpCode.trim() : undefined
    );
    setSubmitting(false);

    if (result.requirePasswordChange && result.tempToken) {
      setTempToken(result.tempToken);
      setStage("change_password");
      setNewPassword("");
      setConfirmNewPassword("");
      setLocalError(null);
      return;
    }

    if (result.success && result.user) {
      const targetRoute = getDashboardRoute(result.user.role);
      router.push(targetRoute);
    } else if (result.error) {
      setLocalError(result.error);
    }
  };

  // Stage 3: Initial Password Change Submission
  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessNotice(null);
    clearError();

    if (!newPassword || newPassword.length < 10) {
      setLocalError("New password must be at least 10 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setLocalError("Passwords do not match. Please verify and re-enter.");
      return;
    }

    if (!tempToken) {
      setLocalError("Password change session expired. Please sign in again.");
      setStage("credentials");
      return;
    }

    setSubmitting(true);
    const result = await changeInitialPassword(tempToken, newPassword);
    setSubmitting(false);

    if (result.success) {
      setSuccessNotice("Password established successfully! Please sign in with your new permanent password.");
      setStage("credentials");
      setPassword("");
      setTempToken(null);
      setMfaToken(null);
    } else if (result.error) {
      setLocalError(result.error);
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-8 sm:py-12 px-3 sm:px-6 lg:px-8 bg-[radial-gradient(1000px_500px_at_0%_0%,rgba(128,15,53,0.08),transparent_60%),radial-gradient(900px_500px_at_100%_100%,rgba(215,168,75,0.10),transparent_60%)] bg-[#F5F4F8]">
      <div className="w-full max-w-5xl grid lg:grid-cols-[1.05fr_1fr] bg-white rounded-[1.75rem] shadow-[0_30px_80px_-30px_rgba(23,36,58,0.45)] ring-1 ring-[#ECEAF1] overflow-hidden">
        {/* Showcase Panel (burgundy → ink with calligraphy & quill) */}
        <div className="relative overflow-hidden text-white px-6 py-7 sm:px-10 sm:py-10 lg:py-14 flex flex-col justify-between bg-[linear-gradient(140deg,#5A0B26_0%,#3B0F22_40%,#1C1A2E_75%,#17243A_100%)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(500px_260px_at_80%_10%,rgba(215,168,75,0.25),transparent_70%)]" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[repeating-linear-gradient(135deg,#fff_0_2px,transparent_2px_16px)]" />
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="pointer-events-none absolute -right-6 -bottom-8 w-40 h-40 sm:w-56 sm:h-56 lg:w-72 lg:h-72 opacity-20 text-[#D7A84B]"
          >
            <path
              fill="currentColor"
              d="M92 4C62 8 38 26 26 52c-4 9-6 18-7 27l-7 17 4 2 7-16c9-2 18-5 26-10 2-1 1-3-1-3-6 1-12 1-17 0 10-2 20-6 28-12 2-1 1-3-1-3-5 0-10 0-14-1 10-4 19-11 26-20 2-2 0-4-2-3-4 1-8 2-12 2C73 25 84 15 92 4z"
            />
          </svg>

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-full bg-white/10 p-1 ring-1 ring-[#D7A84B]/60 flex items-center justify-center">
                <Image
                  src="/images/logo-mark.png"
                  alt="Ta'meer-e-Rekhta Logo"
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
              <span className="font-urdu text-2xl sm:text-3xl font-bold leading-[1.9] text-white drop-shadow-[0_2px_10px_rgba(215,168,75,0.35)]">
                تعمیرِ ریختہ
              </span>
            </Link>
            <p className="font-serif text-lg sm:text-xl text-[#F0DDB0] tracking-wide -mt-1">Tameer-e-Rekhta</p>
            <p className="mt-1 text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-white/60">
              Literature • Culture • Community
            </p>
          </div>

          <div className="relative mt-6 lg:mt-12">
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
              Management Portal
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#E9D3A1] font-medium">
              Organize <span className="text-white/40">|</span> Collaborate <span className="text-white/40">|</span> Grow
            </p>
            <p className="hidden sm:block mt-4 text-sm text-white/70 max-w-sm leading-relaxed">
              A centralized platform to manage all departments, workflows and activities of Tameer-e-Rekhta.
            </p>
          </div>

          <figure className="relative hidden lg:block mt-12 max-w-xs">
            <span className="font-serif text-5xl leading-none text-[#D7A84B]">&ldquo;</span>
            <blockquote className="font-serif italic text-lg text-white/85 -mt-3">
              Literature is the soul of a nation.
            </blockquote>
            <figcaption className="mt-2 text-xs text-white/50">— Tameer-e-Rekhta</figcaption>
          </figure>
        </div>

        {/* Form Panel */}
        <div className="px-5 py-8 sm:px-10 sm:py-12 lg:px-12 space-y-7 flex flex-col justify-center">
        {/* Brand Header */}
        <div className="text-center">
          <div>
            {stage === "credentials" && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDF2F4] text-[#800F35] border border-[#800F35]/15">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#800F35]" />
                  Secure Access
                </span>
                <h2 className="mt-3 text-2xl sm:text-[28px] font-bold font-heading text-[#17243A]">
                  Welcome Back
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-gray-600">
                  Login to your portal account to continue
                </p>
              </>
            )}

            {stage === "mfa" && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  Multi-Factor Authentication
                </span>
                <h2 className="mt-3 text-2xl font-bold font-heading text-[#17243A]">
                  Two-Factor Verification
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-gray-600">
                  {isRecoveryCode
                    ? "Enter an unused backup recovery code to access your account."
                    : "Enter the 6-digit code from your authenticator app (Google Authenticator, Authy, or 1Password)."}
                </p>
              </>
            )}

            {stage === "change_password" && (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  Security Governance Requirement
                </span>
                <h2 className="mt-3 text-2xl font-bold font-heading text-[#17243A]">
                  Set Permanent Password
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-gray-600">
                  First-time login requires establishing a new permanent password (minimum 10 characters).
                </p>
              </>
            )}
          </div>
        </div>

        {/* Success Notice */}
        {successNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-800 text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1 font-medium">{successNotice}</div>
          </div>
        )}

        {/* Error Alert */}
        {displayError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-800 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium">{displayError}</p>
            </div>
          </div>
        )}

        {/* STAGE 1: CREDENTIALS FORM */}
        {stage === "credentials" && (
          <form className="mt-6 space-y-5" onSubmit={handleCredentialsSubmit}>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@rekhta.org"
                  autoComplete="email"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#F7F6F9] border border-[#E7E4EC] rounded-xl focus:bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800F35]/30 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  href="/portal/forgot-password"
                  className="text-xs font-medium text-[#800F35] hover:text-[#17243A] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F7F6F9] border border-[#E7E4EC] rounded-xl focus:bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800F35]/30 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-gray-600">
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-gray-300 text-[#800F35] accent-[#800F35] focus:ring-[#800F35]/30 w-3.5 h-3.5"
                />
                Remember my session
              </label>
              <Link
                href="/portal/activate"
                className="font-medium text-[#800F35] hover:text-[#17243A] hover:underline"
              >
                Activate invited account
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting || loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8E1240] to-[#6A0C2C] hover:from-[#7A0F37] hover:to-[#560A23] shadow-[#800F35]/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#800F35]/30 shadow-md hover:shadow-lg disabled:opacity-60 transition-all duration-200"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Authenticating...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  Sign In to Portal
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>
        )}

        {/* STAGE 2: MFA VERIFICATION FORM */}
        {stage === "mfa" && (
          <form className="mt-6 space-y-5" onSubmit={handleMfaSubmit}>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                {isRecoveryCode ? "Backup Recovery Code" : "6-Digit Authenticator Code"}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Smartphone className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  required
                  autoFocus
                  maxLength={isRecoveryCode ? 10 : 6}
                  placeholder={isRecoveryCode ? "XXXX-XXXX" : "123456"}
                  autoComplete="one-time-code"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#F7F6F9] border border-[#E7E4EC] rounded-xl focus:bg-white text-sm font-mono tracking-widest text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800F35]/30 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsRecoveryCode(!isRecoveryCode);
                  setTotpCode("");
                  setLocalError(null);
                }}
                className="font-medium text-[#800F35] hover:text-[#17243A] hover:underline"
              >
                {isRecoveryCode ? "← Use Authenticator App (TOTP)" : "Use Backup Recovery Code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage("credentials");
                  setMfaToken(null);
                  setTotpCode("");
                  setLocalError(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8E1240] to-[#6A0C2C] hover:from-[#7A0F37] hover:to-[#560A23] shadow-[#800F35]/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#800F35]/30 shadow-md hover:shadow-lg disabled:opacity-60 transition-all duration-200"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Verifying Code...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  Verify & Continue
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>
        )}

        {/* STAGE 3: INITIAL PASSWORD CHANGE FORM */}
        {stage === "change_password" && (
          <form className="mt-6 space-y-5" onSubmit={handleChangePasswordSubmit}>
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                New Permanent Password (min. 10 chars)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={10}
                  placeholder="••••••••••••"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-10 py-2.5 bg-[#F7F6F9] border border-[#E7E4EC] rounded-xl focus:bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800F35]/30 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Confirm Permanent Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  minLength={10}
                  placeholder="••••••••••••"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#F7F6F9] border border-[#E7E4EC] rounded-xl focus:bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800F35]/30 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8E1240] to-[#6A0C2C] hover:from-[#7A0F37] hover:to-[#560A23] shadow-[#800F35]/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#800F35]/30 shadow-md hover:shadow-lg disabled:opacity-60 transition-all duration-200"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving Password...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  Establish Password & Continue
                  <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>
        )}

        {/* Footer Navigation */}
        <div className="pt-4 border-t border-gray-100 text-center">
          <Link
            href="/"
            className="text-xs text-gray-500 hover:text-[#800F35] font-medium transition-colors"
          >
            ← Back to Public Website
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
