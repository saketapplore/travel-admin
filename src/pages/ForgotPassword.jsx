import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import authService from '../services/authService';
import logo from '../assets/logo.png';
import loginBg from '../assets/login-bg.png';

const RESEND_SECONDS = 60;

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One number', test: (p) => /[0-9]/.test(p) },
  { label: 'One special character', test: (p) => /[^A-Za-z0-9]/.test(p) }
];

const inputClass =
  'w-full px-5 py-4 bg-white/10 border border-white/30 rounded-2xl text-white placeholder:text-white/70 placeholder:font-bold font-extrabold focus:ring-2 focus:ring-white/50 focus:border-transparent outline-none transition-all backdrop-blur-md';
const labelClass = 'block text-sm font-black text-white uppercase tracking-widest pl-1';
const primaryButtonClass =
  'w-full bg-white text-orange-600 font-black py-4 rounded-2xl transition-all duration-300 shadow-[0_4px_15px_0_rgba(255,255,255,0.2)] hover:shadow-[0_4px_25px_0_rgba(255,255,255,0.4)] hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98] text-lg uppercase tracking-tight';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState('email'); // 'email' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const requestOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email');
      return;
    }
    setLoading(true);
    try {
      const response = await authService.forgotPassword(email.trim());
      toast.success(
        response.data?.message || 'If this is a Super Admin email, an OTP has been sent.',
        {
          duration: 6000
        }
      );
      setSecondsLeft(RESEND_SECONDS);
      setStep('reset');
    } catch (err) {
      toast.error(err?.message || 'Could not send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      toast.error('Enter the 6-digit OTP sent to your email');
      return;
    }
    if (!PASSWORD_RULES.every((rule) => rule.test(newPassword))) {
      toast.error('Password does not meet all the requirements');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.resetPassword({
        email: email.trim(),
        otp,
        newPassword
      });
      toast.success(response.data?.message || 'Password reset successfully');
      navigate('/login');
    } catch (err) {
      toast.error(err?.message || 'Could not reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden font-sans"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${loginBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="backdrop-blur-xl bg-white/20 rounded-[2rem] shadow-[0_8px_32px_0_rgba(31,38,135,0.37)] w-full max-w-md p-10 border border-white/40">
        <div className="text-center mb-8">
          <img
            src={logo}
            alt="Travel Rumours Logo"
            className="w-24 h-24 mx-auto object-contain rounded-3xl shadow-xl border border-white/50 mb-4"
          />
          <h1 className="text-3xl font-black text-white mb-2 tracking-tighter drop-shadow-md">
            RESET PASSWORD
          </h1>
          <p className="font-bold text-white/90 text-xs drop-shadow-sm">
            {step === 'email'
              ? 'Available for Super Admin accounts only. We will email you a one-time code.'
              : `Enter the 6-digit code sent to ${email.trim()} and choose a new password.`}
          </p>
        </div>

        {step === 'email' ? (
          <form onSubmit={requestOtp} className="space-y-8">
            <div className="space-y-2">
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="Enter your Super Admin email"
                autoComplete="email"
                required
              />
            </div>
            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={submitReset} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="otp" className={labelClass}>
                OTP
              </label>
              <input
                type="text"
                id="otp"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className={`${inputClass} tracking-[0.5em] text-center`}
                placeholder="------"
                autoComplete="one-time-code"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="newPassword" className={labelClass}>
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputClass} pr-12`}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <ul className="pl-1 pt-1 space-y-0.5">
                {PASSWORD_RULES.map((rule) => (
                  <li
                    key={rule.label}
                    className={`text-[11px] font-bold ${
                      rule.test(newPassword) ? 'text-green-300' : 'text-white/60'
                    }`}
                  >
                    {rule.test(newPassword) ? '✓' : '•'} {rule.label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" disabled={loading} className={primaryButtonClass}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={requestOtp}
                disabled={loading || secondsLeft > 0}
                className="text-xs font-bold text-white/80 hover:text-white underline underline-offset-4 disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed"
              >
                {secondsLeft > 0 ? `Resend OTP in ${secondsLeft}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-bold text-white/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
