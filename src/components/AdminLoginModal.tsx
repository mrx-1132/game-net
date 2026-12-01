import React, { useState } from 'react';
import { generateOverrideChallenge, verifyOverrideCode } from '../adminOverrideCrypto';
import { X, Lock, User, Check, AlertCircle, ShieldCheck, Eye, EyeOff, KeyRound, Copy, CheckCircle2, ArrowRight } from 'lucide-react';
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
  /** ثبت نام‌کاربری/رمز عبور جدیدِ مدیریت پس از دسترسی اضطراریِ موفق */
  onSaveAdminUsername?: (username: string) => void;
  onSaveAdminPassword?: (passwordHash: string) => void;
  /** برای ثبت در گزارش سیستم که دسترسی اضطراری استفاده شده است */
  onOverrideUsed?: () => void;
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
  onSaveAdminUsername,
  onSaveAdminPassword,
  onOverrideUsed,
}: AdminLoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  // ---- دسترسی اضطراری (Admin Override) ----
  const [overrideStep, setOverrideStep] = useState<'closed' | 'challenge' | 'reset'>('closed');
  const [challenge, setChallenge] = useState('');
  const [overrideCode, setOverrideCode] = useState('');
  const [overrideError, setOverrideError] = useState('');
  const [overrideBusy, setOverrideBusy] = useState(false);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [newUser, setNewUser] = useState('admin');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');

  const startOverride = () => {
    setChallenge(generateOverrideChallenge());
    setOverrideCode('');
    setOverrideError('');
    setOverrideStep('challenge');
  };

  const closeOverride = () => {
    setOverrideStep('closed');
    setOverrideCode('');
    setOverrideError('');
    setNewPass('');
    setNewPass2('');
  };

  const copyChallenge = async () => {
    try {
      await navigator.clipboard.writeText(challenge);
      setChallengeCopied(true);
      setTimeout(() => setChallengeCopied(false), 1500);
    } catch {
      /* اگر کپیِ خودکار کار نکرد، کاربر خودش متن را انتخاب و کپی می‌کند */
    }
  };

  const handleVerifyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setOverrideError('');
    setOverrideBusy(true);
    try {
      const ok = await verifyOverrideCode(challenge, overrideCode);
      if (!ok) {
        setOverrideError('کد وارد شده صحیح نیست یا منقضی شده است. چالش جدیدی دریافت کنید.');
        return;
      }
      setNewUser(adminUsername || 'admin');
      setOverrideStep('reset');
      onOverrideUsed?.();
    } finally {
      setOverrideBusy(false);
    }
  };

  const handleResetCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setOverrideError('');
    if (!newUser.trim()) {
      setOverrideError('نام کاربری نمی‌تواند خالی باشد.');
      return;
    }
    if (newPass.length < 4) {
      setOverrideError('رمز عبور باید حداقل ۴ کاراکتر باشد.');
      return;
    }
    if (newPass !== newPass2) {
      setOverrideError('تکرار رمز عبور مطابقت ندارد.');
      return;
    }
    const { sha256Hash } = await import('../utils');
    const hash = await sha256Hash(newPass);
    onSaveAdminUsername?.(newUser.trim());
    onSaveAdminPassword?.(hash);
    closeOverride();
    onLoginSuccess();
    setUsername('');
    setPassword('');
    onClose();
  };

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
                {overrideStep === 'challenge' ? 'دسترسی اضطراری' : overrideStep === 'reset' ? 'تعیین رمز جدید' : (isMandatory ? 'احراز هویت اجباری' : 'ورود به سیستم')}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {overrideStep === 'challenge' ? 'بدون نیاز به رمز عبور قبلی' : overrideStep === 'reset' ? 'یک نام کاربری و رمز تازه تعیین کنید' : (isMandatory ? 'اپراتور / مدیریت کل' : 'مدیر سیستم / اپراتور شیفت')}
              </p>
            </div>
          </div>
          {overrideStep !== 'closed' ? (
            <button
              type="button"
              onClick={closeOverride}
              className="p-1.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-bold"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت</span>
            </button>
          ) : !isMandatory && (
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

        overrideStep === 'challenge' ? (
          <form onSubmit={handleVerifyOverride} className="relative px-5 pb-6 space-y-4">
            <p className="text-[10px] text-slate-400 leading-relaxed text-center">
              این متن «چالش» را عیناً کپی کنید و با <code dir="ltr" className="text-slate-300">scripts/sign-admin-override.mjs</code> روی کامپیوتری که کلید خصوصیِ دسترسی اضطراری آنجاست اجرا کنید؛ کدی که می‌گیرید را پایین پیست کنید.
            </p>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold block">چالش</label>
              <div className="relative">
                <textarea
                  readOnly
                  dir="ltr"
                  value={challenge}
                  rows={2}
                  onFocus={(e) => e.target.select()}
                  className="w-full pl-10 pr-3 py-2.5 bg-surface-0b0e14 border border-white/10 rounded-2xl text-slate-200 text-[11px] font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
                <button
                  type="button"
                  onClick={copyChallenge}
                  className="absolute left-2.5 top-2.5 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="کپی چالش"
                >
                  {challengeCopied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {overrideError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] rounded-2xl flex items-start gap-2 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{overrideError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold block">کدِ پاسخ</label>
              <input
                type="text"
                dir="ltr"
                required
                autoFocus
                placeholder="کدی که اسکریپت به شما داد را اینجا پیست کنید"
                value={overrideCode}
                onChange={(e) => setOverrideCode(e.target.value)}
                className="w-full px-3 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-xs font-mono"
              />
            </div>

            <div className="flex gap-3 pt-2 text-xs">
              <button
                type="submit"
                disabled={overrideBusy || !overrideCode.trim()}
                className="flex-1 py-3 bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-extrabold rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{overrideBusy ? 'در حال بررسی…' : 'تأیید کد'}</span>
              </button>
              <button
                type="button"
                onClick={startOverride}
                className="px-4 py-3 bg-surface-0b0e14 hover:bg-white/5 text-slate-400 font-semibold rounded-2xl border border-white/10 transition-all cursor-pointer text-[10px]"
                title="چالش تازه بگیرید (اگر منقضی شده)"
              >
                چالش تازه
              </button>
            </div>
          </form>
        ) : overrideStep === 'reset' ? (
          <form onSubmit={handleResetCredentials} className="relative px-5 pb-6 space-y-4">
            <p className="text-[10px] text-slate-400 leading-relaxed text-center">
              دسترسی اضطراری تأیید شد. اکنون یک نام کاربری و رمز عبور تازه برای مدیریت تعیین کنید.
            </p>

            {overrideError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] rounded-2xl flex items-start gap-2 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{overrideError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold block">نام کاربری جدید</label>
              <input
                type="text"
                required
                autoFocus
                value={newUser}
                onChange={(e) => setNewUser(e.target.value)}
                className="w-full px-3 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold block">رمز عبور جدید</label>
              <input
                type="password"
                required
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                className="w-full px-3 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-bold block">تکرار رمز عبور</label>
              <input
                type="password"
                required
                value={newPass2}
                onChange={(e) => setNewPass2(e.target.value)}
                className="w-full px-3 py-3 bg-surface-0b0e14 border border-white/10 hover:border-white/20 rounded-2xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>ثبت و ورود به مدیریت</span>
            </button>
          </form>
        ) : (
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

          <button
            type="button"
            onClick={startOverride}
            className="w-full flex items-center justify-center gap-1.5 text-[10px] text-slate-500 hover:text-amber-400 transition-colors cursor-pointer pt-1"
          >
            <KeyRound className="w-3 h-3" />
            <span>دسترسی اضطراری (فراموشی همه‌ی رمزها)</span>
          </button>

          {isDemo && (
            <div className="text-[9px] text-slate-500 text-center pt-1">
              مدیریت کل دمو: <span className="font-mono text-slate-400 font-bold">admin</span> / <span className="font-mono text-slate-400 font-bold">123</span>
            </div>
          )}
        </form>
        )
      </div>
    </div>
  );
}
