import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Lock,
  Mail,
  User,
  Phone,
  GraduationCap,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

export const LoginView: React.FC = () => {
  const { loginWithCredentials, registerAccount, showToast } = useApp();

  // Separate authentication phases: `/` for Students only; `/tutor` for Admin/Tutor Usha Sri only
  const isTutorPhase =
    typeof window !== 'undefined' &&
    (window.location.pathname.toLowerCase().startsWith('/tutor') ||
      new URLSearchParams(window.location.search).get('portal') === 'tutor');

  const role: 'student' | 'tutor' = isTutorPhase ? 'tutor' : 'student';
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [parentName, setParentName] = useState('');
  const [grade, setGrade] = useState('Class 10');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState(false);

  useEffect(() => {
    api
      .getAuthConfig()
      .then((cfg) => setGoogleOAuthEnabled(cfg.googleOAuthEnabled))
      .catch(() => setGoogleOAuthEnabled(false));

    const params = new URLSearchParams(window.location.search);
    const authError = params.get('auth_error');
    if (authError) {
      setErrorMsg('Google sign-in could not be completed. Please sign in with your credentials.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await loginWithCredentials(identifier, password, role);
      } else {
        await registerAccount({
          name,
          email,
          password,
          role,
          parentName: role === 'student' ? parentName : undefined,
          phone: role === 'student' ? phone : undefined,
          grade: role === 'student' ? grade : undefined,
        });
      }
    } catch (err) {
      setErrorMsg((err as Error).message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleOAuthEnabled) {
      window.location.href = `/api/auth/google?role=${role}`;
      return;
    }
    showToast('Google Sign-In requires GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-elevated border border-surface-border overflow-hidden animate-fade-in">
        {/* Top Brand Bar */}
        <div className="bg-gradient-to-r from-primary-dark via-primary to-primary-light p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white text-primary flex items-center justify-center font-extrabold text-xl shadow-soft">
                ₹
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">Teachflow</h1>
                <p className="text-[11px] text-emerald-100/90 font-medium">
                  Usha Sri Home Tuition & Coaching
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" /> Private
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {/* Isolated Portal Phase Indicator (Student login never shows Tutor login) */}
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-primary bg-emerald-50 px-2.5 py-1 rounded-full mb-1.5 border border-emerald-100">
                {role === 'tutor' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Tutor Admin Portal
                  </>
                ) : (
                  <>
                    <GraduationCap className="w-3.5 h-3.5" /> Student Portal
                  </>
                )}
              </span>
              <h2 className="text-base font-extrabold text-navy">
                {mode === 'login'
                  ? role === 'tutor'
                    ? 'Tutor Admin Sign In'
                    : 'Student Private Sign In'
                  : 'Create Student Account'}
              </h2>
            </div>
            {role === 'student' && (
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setErrorMsg(null);
                }}
                className="text-xs font-bold text-primary hover:underline self-end"
              >
                {mode === 'login' ? 'New user? Sign up' : 'Already registered? Sign in'}
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1">Email *</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy mb-1">Phone</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>

                {role === 'student' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-navy mb-1">Parent Name</label>
                      <input
                        type="text"
                        placeholder="Parent / Guardian"
                        value={parentName}
                        onChange={(e) => setParentName(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-navy mb-1">Class</label>
                      <select
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-primary"
                      >
                        <option value="Class 8">Class 8</option>
                        <option value="Class 9">Class 9</option>
                        <option value="Class 10">Class 10</option>
                        <option value="Class 11">Class 11</option>
                        <option value="Class 12">Class 12</option>
                      </select>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Email or 10-Digit Phone Number *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder={role === 'tutor' ? 'ushasri.tutor@gmail.com' : 'Email or phone number'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-navy mb-1">
                Password / Private Passcode *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  placeholder="Enter your passcode"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-navy"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-soft transition-all flex items-center justify-center gap-2"
            >
              <span>
                {submitting
                  ? 'Verifying...'
                  : mode === 'login'
                  ? `Sign In as ${role === 'tutor' ? 'Tutor' : 'Student'}`
                  : 'Create Private Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Optional Google Sign-In */}
          {googleOAuthEnabled && (
            <>
              <div className="relative flex items-center">
                <div className="flex-grow border-t border-gray-200" />
                <span className="px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                  or
                </span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-navy shadow-2xs transition-all flex items-center justify-center gap-2.5"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </>
          )}

          {/* Privacy Note */}
          <p className="text-[11px] text-center text-gray-400 pt-1 flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3 text-primary" />
            <span>Private session • Only your authorized data is accessible</span>
          </p>
        </div>
      </div>
    </div>
  );
};
