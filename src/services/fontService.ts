// انتخاب فونت دلخواه برای متن‌ها و اعداد برنامه
// - فونت نصب‌شده روی ویندوز (با نام)
// - آپلود فایل فونت (.ttf / .otf / .woff / .woff2) که داخل IndexedDB ذخیره می‌شود
// تنظیم با عوض‌کردن متغیرهای CSS ‎--font-sans و ‎--font-mono اعمال می‌شود.

const LS_KEY = 'gamenet_font_settings_v1';
const DB_NAME = 'gamenet-fonts';
const STORE = 'fonts';

export const DEFAULT_SANS_STACK = '"Vazirmatn", "Inter", ui-sans-serif, system-ui, sans-serif';
export const DEFAULT_MONO_STACK = '"JetBrains Mono", ui-monospace, monospace';

/** مقدار 'default' = فونت پیش‌فرض برنامه ، 'same' (فقط برای اعداد) = همان فونت متن ، در غیر این‌صورت نام family */
export interface FontSettings {
  text: string;
  numbers: string;
}

export interface UploadedFont {
  family: string;
  label: string;
}

export const DEFAULT_FONT_SETTINGS: FontSettings = { text: 'default', numbers: 'default' };

/** فونت‌های رایج ویندوز/فارسی که اگر نصب باشند پیشنهاد می‌شوند */
export const COMMON_FONTS = [
  'Tahoma', 'Segoe UI', 'Arial', 'Calibri', 'Times New Roman', 'Verdana', 'Consolas',
  'Vazirmatn', 'IRANSans', 'IRANSansX', 'B Nazanin', 'B Titr', 'B Yekan', 'B Koodak', 'Shabnam', 'Sahel', 'Samim', 'Yekan Bakh',
];

const q = (name: string) => `"${name.replace(/["\\]/g, '')}"`;

// ---------------- تنظیمات ----------------
export function readFontSettings(): FontSettings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { ...DEFAULT_FONT_SETTINGS };
    const p = JSON.parse(raw);
    return {
      text: typeof p.text === 'string' && p.text ? p.text : 'default',
      numbers: typeof p.numbers === 'string' && p.numbers ? p.numbers : 'default',
    };
  } catch {
    return { ...DEFAULT_FONT_SETTINGS };
  }
}

export function writeFontSettings(s: FontSettings) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch (e) {
    console.error('Failed to save font settings', e);
  }
}

export function applyFontSettings(s: FontSettings) {
  const root = document.documentElement;
  const sansStack = s.text === 'default' ? DEFAULT_SANS_STACK : `${q(s.text)}, ${DEFAULT_SANS_STACK}`;

  if (s.text === 'default') root.style.removeProperty('--font-sans');
  else root.style.setProperty('--font-sans', sansStack);

  if (s.numbers === 'default') {
    root.style.removeProperty('--font-mono');
  } else if (s.numbers === 'same') {
    if (s.text === 'default') root.style.removeProperty('--font-mono');
    else root.style.setProperty('--font-mono', sansStack);
  } else {
    root.style.setProperty('--font-mono', `${q(s.numbers)}, ${DEFAULT_MONO_STACK}`);
  }
}

// ---------------- IndexedDB ----------------
interface StoredFont {
  family: string;
  label: string;
  type: string;
  data: ArrayBuffer;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'family' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbAll(): Promise<StoredFont[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    r.onsuccess = () => resolve(r.result as StoredFont[]);
    r.onerror = () => reject(r.error);
  });
}

async function dbPut(f: StoredFont): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(f);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDelete(family: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(family);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------------- فونت‌های آپلودشده ----------------
async function registerFace(family: string, data: ArrayBuffer) {
  const face = new FontFace(family, data);
  await face.load();
  document.fonts.add(face);
}

export async function listUploadedFonts(): Promise<UploadedFont[]> {
  try {
    return (await dbAll()).map((f) => ({ family: f.family, label: f.label }));
  } catch {
    return [];
  }
}

export const MAX_FONT_BYTES = 8 * 1024 * 1024;

/** فایل فونت را ثبت و ذخیره می‌کند و نام family آن را برمی‌گرداند. در صورت خطا Error می‌دهد. */
export async function importFontFile(file: File): Promise<UploadedFont> {
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw new Error('فرمت فایل باید ttf، otf، woff یا woff2 باشد.');
  if (file.size > MAX_FONT_BYTES) throw new Error('حجم فایل فونت بیشتر از ۸ مگابایت است.');
  const data = await file.arrayBuffer();
  const label = file.name.replace(/\.[^.]+$/, '');
  const family = `GN ${label.replace(/["\\]/g, '')}`;
  try {
    await registerFace(family, data.slice(0));
  } catch {
    throw new Error('این فایل به‌عنوان فونت معتبر خوانده نشد.');
  }
  try {
    await dbPut({ family, label, type: file.type, data });
  } catch {
    throw new Error('ذخیره‌ی فونت در حافظه‌ی برنامه ممکن نشد.');
  }
  return { family, label };
}

export async function removeUploadedFont(family: string): Promise<void> {
  try {
    document.fonts.forEach((f) => {
      if (f.family.replace(/["']/g, '') === family) document.fonts.delete(f);
    });
  } catch { /* ignore */ }
  await dbDelete(family);
}

/** در شروع برنامه صدا زده می‌شود: ابتدا تنظیمات اعمال و سپس فونت‌های آپلودشده ثبت می‌شوند */
export async function initFonts() {
  try {
    applyFontSettings(readFontSettings());
    const all = await dbAll();
    for (const f of all) {
      try { await registerFace(f.family, f.data.slice(0)); } catch { /* فونت خراب نادیده گرفته می‌شود */ }
    }
  } catch (e) {
    console.error('initFonts failed', e);
  }
}

// ---------------- فونت‌های نصب‌شده ----------------
/** فهرست family فونت‌های نصب‌شده (اگر مرورگر پشتیبانی کند)؛ وگرنه آرایه‌ی خالی */
export async function queryInstalledFonts(): Promise<string[]> {
  try {
    const fn = (window as any).queryLocalFonts;
    if (typeof fn !== 'function') return [];
    const list: { family: string }[] = await fn.call(window);
    return Array.from(new Set(list.map((f) => f.family))).sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

/** بررسی نصب‌بودن یک فونت با اندازه‌گیری عرض متن روی canvas */
export function isFontAvailable(name: string): boolean {
  try {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) return true;
    const sample = 'abcdefghijklmnopqrstuvwxyz0123456789 سلام گیم‌نت';
    for (const base of ['monospace', 'serif', 'sans-serif']) {
      ctx.font = `32px ${base}`;
      const w0 = ctx.measureText(sample).width;
      ctx.font = `32px ${q(name)}, ${base}`;
      if (ctx.measureText(sample).width !== w0) return true;
    }
    return false;
  } catch {
    return true;
  }
}
