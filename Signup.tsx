import React, { useState } from "react";
import { authService } from "../firebase";
import { Eye, EyeOff, AlertCircle, CheckCircle, ArrowRight, ArrowLeft, Copy, Check, ExternalLink } from "lucide-react";

interface SignupProps {
  onSignupSuccess: (user: any) => void;
  onNavigateToLogin: () => void;
  onBackToLanding?: () => void;
}

export default function Signup({ onSignupSuccess, onNavigateToLogin, onBackToLanding }: SignupProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const currentDomain = typeof window !== "undefined" ? window.location.hostname : "";
  const isUnauthorizedDomainError = error?.toLowerCase().includes("unauthorized-domain");

  const copyToClipboard = () => {
    if (currentDomain) {
      navigator.clipboard.writeText(currentDomain);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleEnableSandbox = () => {
    authService.enableSandboxMode();
    setSuccessMessage("Switched to Local Sandbox Mode! Launching application...");
    setTimeout(() => {
      onSignupSuccess(authService.getCurrentUser());
      window.location.reload();
    }, 1000);
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (!agreeToTerms) {
      setError("You must agree to the Terms of Service.");
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const user = await authService.signUpWithEmail(email, password, fullName);
      setSuccessMessage("Account created successfully! Welcome to Community Hero.");
      setTimeout(() => {
        onSignupSuccess(user);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Signup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const user = await authService.signInWithGoogle();
      setSuccessMessage("Signed in with Google successfully! Redirecting...");
      setTimeout(() => {
        onSignupSuccess(user);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Google registration failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="signup-page-container" className="min-h-screen w-screen bg-[#f3f4f6] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div id="signup-card" className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden p-8 space-y-6 flex flex-col">
        
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="group flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#2563EB] transition-all cursor-pointer self-start -mt-4 -ml-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Dashboard</span>
          </button>
        )}

        {/* Header Logo & Title */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 bg-gradient-to-br from-[#2563EB] to-[#3b82f6] rounded-xl flex items-center justify-center font-bold text-white text-2xl shadow-lg shadow-blue-500/20">
            C
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Community Hero</h2>
          <p className="text-sm text-slate-500">Empower, report, and transform your neighborhood</p>
        </div>

        {/* Action feedback notifications */}
        {error && (
          <div className="space-y-3">
            <div className="p-3.5 bg-red-50 text-red-600 rounded-xl border border-red-100 text-xs flex items-start gap-2.5 animate-pulse">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            
             {isUnauthorizedDomainError && (
              <div className="p-4 bg-blue-50 text-slate-800 rounded-xl border border-blue-100 text-xs space-y-3">
                <p className="font-bold text-blue-700 flex items-center gap-1.5">
                  <ExternalLink className="w-4 h-4" />
                  How to Fix (Authorized Domains)
                </p>
                <p className="leading-relaxed">
                  Firebase requires preview domains to be whitelisted for third-party sign-ins (Google).
                </p>
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-600 uppercase font-mono text-[10px]">1. Copy this domain:</p>
                  <div className="flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                    <code className="text-xs select-all text-blue-600 font-mono break-all flex-1">{currentDomain}</code>
                    <button
                      type="button"
                      onClick={copyToClipboard}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded transition-colors"
                      title="Copy Domain"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <p className="leading-relaxed pt-1">
                  <strong>2. Add to Firebase Console:</strong> Go to <span className="font-semibold">Authentication &gt; Settings &gt; Authorized domains</span>, click <span className="font-semibold">"Add domain"</span>, and paste the copied domain.
                </p>
                
                <div className="pt-2 border-t border-blue-200/50">
                  <p className="text-[11px] text-slate-600 mb-2 font-medium">Or skip configuration entirely and test now:</p>
                  <button
                    type="button"
                    onClick={handleEnableSandbox}
                    className="w-full py-2 px-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold rounded-lg text-xs transition-all shadow-sm flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <span>🚀 Launch Local Sandbox Mode</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 text-xs flex items-start gap-2.5">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Google Sign-In Button */}
        <button
          id="google-signup-btn"
          type="button"
          disabled={isLoading}
          onClick={handleGoogleSignUp}
          className="w-full py-2.5 px-6 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-full font-semibold text-sm flex items-center justify-center gap-3 transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.54 14.98 1 12 1 7.35 1 3.37 3.65 1.39 7.5l3.85 2.99c.9-2.7 3.4-4.45 6.76-4.45z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.44h6.44c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-1.99 3.43-4.92 3.43-8.55z"
            />
            <path
              fill="#FBBC05"
              d="M5.24 10.49c-.23-.69-.36-1.43-.36-2.19s.13-1.5.36-2.19L1.39 3.12C.5 4.9 0 6.89 0 9s.5 4.1 1.39 5.88l3.85-2.99C4.84 11.19 4.71 10.86 5.24 10.49z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.7-2.87c-1.03.69-2.34 1.1-3.96 1.1-3.36 0-6.21-2.05-7.22-4.99L1.23 16.3C3.17 20.17 7.18 23 12 23z"
            />
          </svg>
          <span className="tracking-wide">Sign up with Google</span>
        </button>

        {/* Divider with "or" */}
        <div className="flex items-center justify-center gap-3">
          <div className="h-px bg-slate-200 flex-1"></div>
          <span className="text-xs text-slate-400 uppercase font-mono">or</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </div>

        {/* Signup Form */}
        <form onSubmit={handleEmailSignUp} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 font-mono">FULL NAME</label>
            <input
              id="signup-fullname-input"
              type="text"
              required
              disabled={isLoading}
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 font-mono">EMAIL ADDRESS</label>
            <input
              id="signup-email-input"
              type="email"
              required
              disabled={isLoading}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 font-mono">PASSWORD</label>
            <div className="relative">
              <input
                id="signup-password-input"
                type={showPassword ? "text" : "password"}
                required
                disabled={isLoading}
                placeholder="•••••••• (Min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 font-mono">CONFIRM PASSWORD</label>
            <input
              id="signup-confirm-password-input"
              type="password"
              required
              disabled={isLoading}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
            />
          </div>

          {/* Terms checkbox */}
          <div className="flex items-start gap-2.5 pt-1">
            <input
              id="signup-terms-checkbox"
              type="checkbox"
              checked={agreeToTerms}
              onChange={(e) => setAgreeToTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 border border-slate-300 rounded focus:ring-1 focus:ring-[#2563EB]"
            />
            <label htmlFor="signup-terms-checkbox" className="text-xs text-slate-500 leading-normal select-none">
              I agree to the <span className="text-[#2563EB] cursor-pointer hover:underline">Terms of Service</span> and <span className="text-[#2563EB] cursor-pointer hover:underline">Privacy Policy</span>
            </label>
          </div>

          {/* Create Account Action Button */}
          <button
            id="signup-submit-btn"
            type="submit"
            disabled={isLoading}
            className="relative group overflow-hidden w-full py-3 bg-gradient-to-r from-[#2563EB] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] text-white font-bold rounded-full text-sm transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-75 active:scale-[0.98] cursor-pointer"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-shimmer" />
            {isLoading ? (
              <div className="flex items-center gap-2 z-10">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span className="tracking-wide">Creating Account...</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 z-10">
                <span className="tracking-wide uppercase">Create Account</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </div>
            )}
          </button>
        </form>

        {/* Direct Footer Action Link */}
        <div className="text-center pt-2 space-y-2.5">
          <p className="text-xs text-slate-500">
            Already have an account?{" "}
            <button
              onClick={onNavigateToLogin}
              className="text-[#2563EB] hover:underline font-bold"
            >
              Sign In
            </button>
          </p>
          <div className="pt-2.5 border-t border-slate-100/50 flex flex-col items-center">
            <button
              type="button"
              onClick={handleEnableSandbox}
              className="text-xs text-slate-400 hover:text-indigo-600 font-medium transition-colors flex items-center gap-1 active:scale-[0.97]"
            >
              <span>Trouble signing up? Use Local Sandbox Mode</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
