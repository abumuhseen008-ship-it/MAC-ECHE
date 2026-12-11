import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Store, User } from 'lucide-react';
import { SHOP_NAME } from '../utils/format';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    if (cleanUser === 'admin' && password === 'admin123') {
      setError('');
      onLoginSuccess();
    } else {
      setError('Invalid username or password. Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F3A] flex flex-col lg:flex-row">
      <div className="lg:w-1/2 px-6 py-10 lg:px-16 lg:py-16 flex flex-col justify-between text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              <Store className="w-6 h-6 text-white" />
            </div>
            <span className="font-display font-bold text-base sm:text-lg tracking-tight truncate">
              {SHOP_NAME}
            </span>
          </div>
          <PWAInstallButton variant="header" />
        </div>

        <div className="my-8 lg:my-0 max-w-lg">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
            Daily Sales, Stock &amp; Debtors in One Ledger
          </h1>
          <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed">
            Record cash, transfer, and credit sales, track stock value, manage customer repayments, and export daily or monthly Naira reports offline.
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-4 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Offline Device Storage</span>
          </div>
          <span aria-hidden="true">·</span>
          <span>PDF &amp; Excel Reporting</span>
          <span aria-hidden="true">·</span>
          <span>Naira (₦) Accounting</span>
        </div>
      </div>

      <div className="flex-1 bg-slate-50 rounded-t-3xl lg:rounded-none px-6 py-8 sm:px-12 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
              Manager Sign In
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Sign in to access your store ledger and reports.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full h-12 pl-11 pr-12 rounded-xl border border-slate-300 bg-white text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-13 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-display font-semibold text-base transition-all cursor-pointer shadow-sm"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Credentials: admin / admin123</span>
            <span>Offline Ready</span>
          </div>
        </div>
      </div>
      <OfflineIndicator />
    </div>
  );
};
