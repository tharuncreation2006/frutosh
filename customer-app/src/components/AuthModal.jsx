import React, { useState } from 'react';
import { KeyRound, Phone, ShieldCheck, UserPlus, X } from 'lucide-react';
import { api } from '../services/api';

export default function AuthModal({ onClose, onSuccess }) {
  const [tab, setTab] = useState('login'); // login | otp | register | forgot
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ identifier, password });
      localStorage.setItem('frutosh_customer_token', res.access_token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.register({ name, phone, email: email || null, password });
      localStorage.setItem('frutosh_customer_token', res.access_token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp() {
    setError('');
    setDemoOtpHint('');
    setLoading(true);
    try {
      const res = await api.requestOtp(phone);
      setDemoOtpHint(res.demo_otp);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOtpVerify(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.verifyOtp({ phone, otp });
      localStorage.setItem('frutosh_customer_token', res.access_token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.forgotPassword({ identifier: phone, new_password: password, otp });
      setTab('login');
      setIdentifier(phone);
      setError('');
      alert('Password reset successful! Please sign in.');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fillDemoCustomer() {
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ identifier: '9876543210', password: 'Frutosh@123' });
      localStorage.setItem('frutosh_customer_token', res.access_token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl border border-gold/40 bg-charcoal p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-zinc-400 hover:text-gold"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center mb-5">
          <img
            src="/frutosh-logo.png"
            alt="FRUTOSH CAFÉ"
            className="mx-auto mb-2.5 h-16 w-16 rounded-full object-cover ring-2 ring-gold/50 shadow-lg shadow-gold/20"
          />
          <h2 className="font-serif text-2xl font-bold gold-gradient-text">FRUTOSH CAFÉ</h2>
          <p className="text-xs text-zinc-400 mt-1">Sign in to order, track & save favorites</p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/50 p-1 mb-5 text-xs">
          <button
            onClick={() => { setTab('login'); setError(''); }}
            className={`rounded-lg py-2 font-semibold transition ${
              tab === 'login' ? 'bg-gold text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Password
          </button>
          <button
            onClick={() => { setTab('otp'); setError(''); }}
            className={`rounded-lg py-2 font-semibold transition ${
              tab === 'otp' ? 'bg-gold text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Mobile OTP
          </button>
          <button
            onClick={() => { setTab('register'); setError(''); }}
            className={`rounded-lg py-2 font-semibold transition ${
              tab === 'register' ? 'bg-gold text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Phone number or Email"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => { setTab('forgot'); setError(''); }}
                className="text-xs text-gold hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <button
              disabled={loading}
              className="gold-btn w-full rounded-xl py-2.5 text-sm flex items-center justify-center gap-2"
            >
              <KeyRound className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={fillDemoCustomer}
              className="w-full rounded-xl border border-gold/30 py-2 text-xs text-gold-light hover:bg-gold/10 transition"
            >
              Quick Demo Customer Login (9876543210)
            </button>
          </form>
        )}

        {tab === 'otp' && (
          <form onSubmit={handleOtpVerify} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="flex-1 rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || !phone}
                className="rounded-xl border border-gold px-3 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-black transition"
              >
                Send OTP
              </button>
            </div>
            {demoOtpHint && (
              <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold-light">
                Demo OTP: <strong className="font-mono text-sm">{demoOtpHint}</strong>
              </div>
            )}
            <input
              type="text"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <button
              disabled={loading}
              className="gold-btn w-full rounded-xl py-2.5 text-sm flex items-center justify-center gap-2"
            >
              <Phone className="h-4 w-4" />
              Verify & Login
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number (10 digits)"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address (optional)"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create Password (min 6 chars)"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <button
              disabled={loading}
              className="gold-btn w-full rounded-xl py-2.5 text-sm flex items-center justify-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {tab === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Registered mobile number"
                className="flex-1 rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSendOtp}
                className="rounded-xl border border-gold px-3 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-black"
              >
                Get OTP
              </button>
            </div>
            {demoOtpHint && (
              <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold-light">
                Demo OTP: <strong className="font-mono text-sm">{demoOtpHint}</strong>
              </div>
            )}
            <input
              type="text"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter OTP"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New Password"
              className="w-full rounded-xl border border-zinc-700 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-gold focus:outline-none"
            />
            <button
              disabled={loading}
              className="gold-btn w-full rounded-xl py-2.5 text-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="h-4 w-4" />
              Reset Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
