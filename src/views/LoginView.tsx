import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { TopBannerBackground } from '../components/ui/TopBannerBackground';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Home,
  AlertCircle
} from 'lucide-react';

export const LoginView: React.FC = () => {
  const { setRole, navigateTo, showToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase environment variables are missing. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        const message = error?.message || 'Invalid email or password.';
        setErrorMsg(message);
        showToast(message, 'error');
        setIsSubmitting(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile || !['admin', 'super_admin'].includes(profile.role)) {
        await supabase.auth.signOut();
        const message = 'Admin access required. This account does not have administrator privileges.';
        setErrorMsg(message);
        showToast(message, 'error');
        setIsSubmitting(false);
        return;
      }

      const targetRole: UserRole = profile.role === 'super_admin' ? 'super_admin' : 'admin';
      setRole(targetRole);
      showToast('Logged in successfully! Welcome to the Admin Dashboard.', 'success');
      navigateTo('admin-management');
    } catch (err: any) {
      const message = err?.message || 'Unable to sign in right now. Please try again.';
      setErrorMsg(message);
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F4F9FF] py-3 sm:py-6 overflow-hidden flex flex-col justify-center">
      <TopBannerBackground className="opacity-100" heightClass="h-[360px] sm:h-[440px]" />

      <div className="relative z-10 max-w-md mx-auto px-4 w-full">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-in zoom-in-95 duration-200">
          <div className="relative bg-gradient-to-br from-[#041235] via-[#004B87] to-[#0066B3] py-4 px-6 text-white text-center overflow-hidden">
            <div className="absolute -top-12 -right-12 w-36 h-36 bg-blue-400/25 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-indigo-500/25 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

            <div className="relative z-10">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight drop-shadow-xs">
                Welcome Back Admin
              </h1>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#071B49] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter admin email"
                    className="w-full text-xs sm:text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/15 text-slate-900 bg-white font-medium"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-[#071B49]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!email.trim()) {
                        showToast('Enter your email address first to reset your password', 'warning');
                        return;
                      }
                      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
                      if (error) {
                        showToast(error.message, 'error');
                      } else {
                        showToast('Password reset link sent to your email', 'success');
                      }
                    }}
                    className="text-[11px] text-[#004B87] hover:underline font-semibold cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/15 text-slate-900 bg-white font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#004B87] focus:ring-[#004B87] border-slate-300 cursor-pointer"
                  />
                  <span className="text-xs text-slate-600 font-medium">Keep me signed in</span>
                </label>
              </div>

              <button
                type="submit"
                id="btn-login-submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#004B87] hover:bg-[#003B6D] active:bg-[#002D54] text-white font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center gap-2 mt-3 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </span>
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-semibold cursor-pointer transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Homepage</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
