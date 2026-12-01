// ساخت جفت‌کلید «دسترسی اضطراری به مدیریت» — جدا از کلید بازیابیِ بکاپ
// --------------------------------------------------------------------
// برای وقتی که رمز عبور مدیریت یا همه‌ی اپراتورها فراموش/گم شده باشد.
//
// اجرا:
//   node scripts/generate-admin-override-keypair.mjs
//
// خروجی دو فایل در پوشه‌ی admin-override-key/ کنار پروژه:
//   - public.pem   → داخل src/adminOverrideCrypto.ts به‌جای OVERRIDE_PUBLIC_KEY_PEM بگذارید و commit کنید.
//   - private.pem  → هرگز commit نکنید؛ در جای امنی غیر از گیت‌هاب و غیر از این چت نگه دارید.
//
// هشدار: هرکس این کلید خصوصی را داشته باشد می‌تواند وارد مدیریتِ هر نسخه‌ای از این برنامه شود،
// بدون دانستن هیچ رمز عبوری. فقط خودتان آن را نگه دارید.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'admin-override-key');

if (fs.existsSync(path.join(outDir, 'private.pem'))) {
  console.error('❌ فایل admin-override-key/private.pem از قبل وجود دارد؛ برای جلوگیری از ازبین‌رفتن تصادفیِ کلید قبلی دوباره ساخته نمی‌شود.');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
fs.writeFileSync(path.join(outDir, 'public.pem'), publicKey);
fs.writeFileSync(path.join(outDir, 'private.pem'), privateKey, { mode: 0o600 });

console.log('✅ جفت‌کلید ساخته شد: admin-override-key/public.pem و admin-override-key/private.pem\n');
console.log('مرحله‌ی بعد:');
console.log('  ۱) محتوای public.pem را داخل src/adminOverrideCrypto.ts به‌جای OVERRIDE_PUBLIC_KEY_PEM بگذارید.');
console.log('  ۲) برنامه را بیلد و commit/push کنید.');
console.log('  ۳) فایل private.pem را از پوشه‌ی پروژه بردارید و جای امنی نگه دارید (نه گیت‌هاب، نه این چت).');
console.log('\n--- public.pem ---\n' + publicKey);
