import React, { useEffect, useRef, useState } from 'react';
import { Type, Upload, Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import {
  FontSettings,
  UploadedFont,
  COMMON_FONTS,
  DEFAULT_FONT_SETTINGS,
  applyFontSettings,
  readFontSettings,
  writeFontSettings,
  listUploadedFonts,
  importFontFile,
  removeUploadedFont,
  queryInstalledFonts,
  isFontAvailable,
} from '../services/fontService';

const CUSTOM = '__custom__';

function FontPicker({
  label,
  value,
  onChange,
  uploaded,
  installed,
  allowSame,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  uploaded: UploadedFont[];
  installed: string[];
  allowSame?: boolean;
}) {
  const known = new Set<string>(['default', 'same', ...uploaded.map((u) => u.family), ...installed, ...COMMON_FONTS]);
  const isCustom = !known.has(value);
  const [selectVal, setSelectVal] = useState(isCustom ? CUSTOM : value);
  const [typed, setTyped] = useState(isCustom ? value : '');

  useEffect(() => {
    const c = !known.has(value);
    setSelectVal(c ? CUSTOM : value);
    if (c) setTyped(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, uploaded.length, installed.length]);

  const list = installed.length > 0 ? installed : COMMON_FONTS;
  const missing = value !== 'default' && value !== 'same' && !uploaded.some((u) => u.family === value) && !isFontAvailable(value);

  return (
    <div className="space-y-1.5">
      <label className="text-[10px] text-slate-400 font-bold block">{label}</label>
      <select
        value={selectVal}
        onChange={(e) => {
          const v = e.target.value;
          setSelectVal(v);
          if (v !== CUSTOM) onChange(v);
        }}
        className="w-full px-3 py-2.5 bg-surface-0b0e14 border border-white/10 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
      >
        <option value="default">پیش‌فرض برنامه</option>
        {allowSame && <option value="same">همان فونت متن</option>}
        {uploaded.length > 0 && (
          <optgroup label="فونت‌های آپلودشده">
            {uploaded.map((u) => (
              <option key={u.family} value={u.family}>{u.label}</option>
            ))}
          </optgroup>
        )}
        <optgroup label={installed.length > 0 ? 'فونت‌های نصب‌شده روی این کامپیوتر' : 'فونت‌های رایج (اگر نصب باشند)'}>
          {list.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </optgroup>
        <option value={CUSTOM}>نام دلخواه…</option>
      </select>

      {selectVal === CUSTOM && (
        <input
          type="text"
          dir="ltr"
          value={typed}
          placeholder="نام دقیق فونت نصب‌شده، مثلاً B Nazanin"
          onChange={(e) => setTyped(e.target.value)}
          onBlur={() => typed.trim() && onChange(typed.trim())}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); typed.trim() && onChange(typed.trim()); } }}
          className="w-full px-3 py-2.5 bg-surface-0b0e14 border border-white/10 rounded-xl text-white text-xs font-mono placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-left"
        />
      )}

      {missing && (
        <div className="flex items-center gap-1.5 text-[10px] text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>این فونت روی این کامپیوتر پیدا نشد؛ فونت پیش‌فرض نمایش داده می‌شود.</span>
        </div>
      )}
    </div>
  );
}

export default function FontSettingsCard() {
  const [settings, setSettings] = useState<FontSettings>(() => readFontSettings());
  const [uploaded, setUploaded] = useState<UploadedFont[]>([]);
  const [installed, setInstalled] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const canListInstalled = typeof (window as any).queryLocalFonts === 'function';
  const [listNote, setListNote] = useState('');

  useEffect(() => {
    listUploadedFonts().then(setUploaded);
  }, []);

  // فهرست فونت‌های نصب‌شده نیاز به کلیک کاربر دارد (محدودیت مرورگر)
  const loadInstalled = async () => {
    setListNote('');
    const list = await queryInstalledFonts();
    setInstalled(list);
    if (list.length === 0) setListNote('فهرست فونت‌ها در دسترس نبود؛ می‌توانید «نام دلخواه…» را انتخاب و نام فونت را تایپ کنید.');
  };

  const update = (next: FontSettings) => {
    setSettings(next);
    writeFontSettings(next);
    applyFontSettings(next);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const f = await importFontFile(file);
      setUploaded(await listUploadedFonts());
      update({ ...settings, text: f.family });
    } catch (err: any) {
      setError(err?.message || 'بارگذاری فونت ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (family: string) => {
    if (!confirm('این فونت از برنامه حذف شود؟')) return;
    try {
      await removeUploadedFont(family);
      setUploaded(await listUploadedFonts());
      update({
        text: settings.text === family ? 'default' : settings.text,
        numbers: settings.numbers === family ? 'default' : settings.numbers,
      });
    } catch {
      setError('حذف فونت ممکن نشد.');
    }
  };

  const isDefault = settings.text === 'default' && settings.numbers === 'default';

  return (
    <div className="p-5 bg-surface-151921 border border-white/5 rounded-2xl space-y-5 shadow-xl text-right">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-white tracking-wider flex items-center gap-2 font-sans">
          <Type className="w-4 h-4 text-violet-400" />
          فونت برنامه
        </h3>
        <p className="text-[10px] text-slate-400 leading-normal">
          فونت متن‌ها و اعداد برنامه را با فونت دلخواه خودتان عوض کنید. تنظیم فقط روی همین کامپیوتر ذخیره می‌شود.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FontPicker label="فونت متن‌ها" value={settings.text} onChange={(v) => update({ ...settings, text: v })} uploaded={uploaded} installed={installed} />
        <FontPicker label="فونت اعداد و تایمرها" value={settings.numbers} onChange={(v) => update({ ...settings, numbers: v })} uploaded={uploaded} installed={installed} allowSame />
      </div>

      {/* پیش‌نمایش زنده */}
      <div className="p-4 rounded-2xl bg-surface-0b0e14 border border-white/10 space-y-2">
        <div className="text-[10px] text-slate-500 font-bold">پیش‌نمایش</div>
        <div className="text-sm font-bold text-white">سامانه هوشمند مدیریت گیم‌نت — سیستم ۱، پلی‌استیشن ۲</div>
        <div className="text-xs text-slate-300">گزارش امروز: ثبت سفارش، پرداخت بخشی و تسویه‌حساب</div>
        <div dir="ltr" className="font-mono text-lg font-black text-accent tracking-wide">
          ۰۱:۲۴:۵۶ &nbsp; ۱۲۳٬۴۵۰ تومان &nbsp; 0123456789
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" onChange={handleFile} />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="px-3.5 py-2 bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 border border-violet-500/25 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{busy ? 'در حال بارگذاری…' : 'بارگذاری فایل فونت'}</span>
        </button>
        <button
          type="button"
          disabled={isDefault}
          onClick={() => update({ ...DEFAULT_FONT_SETTINGS })}
          className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>بازگشت به فونت پیش‌فرض</span>
        </button>
        {canListInstalled && installed.length === 0 && (
          <button
            type="button"
            onClick={loadInstalled}
            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            نمایش فونت‌های نصب‌شده روی این کامپیوتر
          </button>
        )}
        <span className="text-[10px] text-slate-500">فرمت‌های مجاز: ttf، otf، woff، woff2 (تا ۸ مگابایت)</span>
      </div>
      {listNote && <div className="text-[10px] text-amber-400">{listNote}</div>}

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uploaded.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] text-slate-500 font-bold">فونت‌های بارگذاری‌شده</div>
          {uploaded.map((u) => (
            <div key={u.family} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface-0b0e14 border border-white/5">
              <span className="text-xs text-slate-200 font-bold truncate" style={{ fontFamily: `"${u.family}", sans-serif` }}>{u.label}</span>
              <button
                type="button"
                onClick={() => handleRemove(u.family)}
                className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="حذف این فونت"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
