import React, { useState } from 'react';
import { X, Lock, User, Check, AlertCircle, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { Operator } from '../types';
import { verifyPasswordHash } from '../utils';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onOperatorLoginSuccess?: (operator: Operator) => void;
  adminPassword?: string;
  adminUsername?: string;
  operators?: Operator[];
  isMandatory?: boolean;
}

export default function AdminLoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  onOperatorLoginSuccess,
  adminPassword = '123',
  adminUsername = 'admin',
  operators = [],
  isMandatory = false,
}: AdminLoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const inputUser = username.trim();
    const inputPass = password;

    // 1. Check Admin Credentials (supports plain text & SHA-256 hash)
    if (inputUser === adminUsername) {
      const isAdminPassValid = await verifyPasswordHash(inputPass, adminPassword);
      if (isAdminPassValid) {
        onLoginSuccess();
        setUsername('');
        setPassword('');
        onClose();
        return;
      }
    }

    // 2. Check Operator Credentials (supports plain text & SHA-256 hash)
    for (const op of operators) {
      if (op.username.trim().toLowerCase() === inputUser.toLowerCase()) {
        const isOpPassValid = await verifyPasswordHash(inputPass, op.password || '');
        if (isOpPassValid) {
          if (!op.isActive) {
            setError(`حساب کاربری اپراتور «${op.name}» غیرفعال گردیده است.`);
            return;
          }
          if (onOperatorLoginSuccess) {
            onOperatorLoginSuccess(op);
          }
          setUsername('');
          setPassword('');
          onClose();
          return;
        }
      }
    }

    setError('نام کاربری یا رمز عبور وارد شده صحیح نمی‌باشد.');
  };

  const isDemo = adminPassword === '123' && adminUsername === 'admin';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md" dir="rtl">
      <div
        className="relative w-full max-w-sm bg-surface-151921 border border-white/10 rounded-3xl overflow-hidden shadow-2xl shadow-black/50 animate-in fade-in zoom-in duration-200 text-xs"
        id="admin-login-modal"
      >
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-blue-500 via-indigo-500 to-violet-500" />
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex items-center justify-between px-5 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white leading-tight">
                {isMandatory ? 'احراز هویت اجباری' : 'ورود به سیستم'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isMandatory ? 'اپراتور / مدیریت کل' : 'مدیر سیستم / اپراتور شیفت'}
              </p>
            </div>
          </div>
          {!isMandatory && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </button>
          )}
          {isMandatory && (
            <span className="px-2.5 py-1 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              ورود اجباری
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="relative px-5 pb-6 space-y-4">
          <p className="text-[10px] text-slate-400 leading-relaxed text-center">
            {isMandatory
              ? 'ورود به سامانه قفل می‌باشد. لطفاً نام‌کاربری و رمز عبور اپراتور یا مدیریت کل را وارد نمایید.'
              : 'لطفاً نام کاربری و رمز عبور (مدیریت کل یا اپراتور تعریف‌شده) را جهت احراز هویت وارد کنید.'}
          </p>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] rounded-2xl flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-400 font-bold block">نام کاربری</label>
            <div className="relative">
              <User className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-400/80 pointer-events-none" />
              <input
                type="text"
                required
                autoFocus
                autoComplete="username"
                placeholder="نام کاربری مدیریت یا اپراتور"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pr-10 pl-3 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-400 font-bold block">رمز عبور</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-400/80 pointer-events-none" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="رمز عبور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pr-10 pl-10 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                aria-label={showPass ? 'پنهان کردن رمز' : 'نمایش رمز'}
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2 text-xs">
            <button
              type="submit"
              className="flex-1 py-3 bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0"
            >
              <Check className="w-4 h-4" />
              <span>تأیید و شروع به کار</span>
            </button>
            {!isMandatory && (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 bg-surface-0b0e14 hover:bg-white/5 text-slate-400 font-semibold rounded-2xl border border-white/10 transition-all cursor-pointer"
              >
                انصراف
              </button>
            )}
          </div>

          {isDemo && (
            <div className="text-[9px] text-slate-500 text-center pt-1">
              مدیریت کل دمو: <span className="font-mono text-slate-400 font-bold">admin</span> / <span className="font-mono text-slate-400 font-bold">123</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
