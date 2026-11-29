// بررسی اینکه کلید خصوصی امضای آپدیت با کلید عمومی داخل برنامه یکی است یا نه
//   node scripts/check-update-key.mjs [مسیر-کلید-خصوصی] [مسیر-کلید-عمومی]
// پیش‌فرض‌ها: update-signing/update-private.pem  و  electron/update-public.pem
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const privFile = path.resolve(process.argv[2] || path.join(root, 'update-signing', 'update-private.pem'));
const pubFile = path.resolve(process.argv[3] || path.join(root, 'electron', 'update-public.pem'));

const read = (f, what) => {
  if (!fs.existsSync(f)) { console.error(`❌ ${what} پیدا نشد: ${f}`); process.exit(1); }
  // فاصله و خط‌های اضافه‌ی ناشی از کپی‌کردن اثری نداشته باشد
  return fs.readFileSync(f, 'utf8').replace(/\r/g, '').trim() + '\n';
};
const fp = (der) => crypto.createHash('sha256').update(der).digest('hex').slice(0, 16);

let privPubDer, pubDer;
try {
  const k = crypto.createPrivateKey(read(privFile, 'کلید خصوصی'));
  if (k.asymmetricKeyType !== 'ed25519') throw new Error(`نوع کلید ${k.asymmetricKeyType} است، باید ed25519 باشد (احتمالاً این کلید لایسنس‌سرور یا چیز دیگری است)`);
  privPubDer = crypto.createPublicKey(k).export({ type: 'spki', format: 'der' });
} catch (e) { console.error(`❌ کلید خصوصی خوانده نشد: ${e.message}`); process.exit(1); }
try {
  pubDer = crypto.createPublicKey(read(pubFile, 'کلید عمومی')).export({ type: 'spki', format: 'der' });
} catch (e) { console.error(`❌ کلید عمومی خوانده نشد: ${e.message}`); process.exit(1); }

console.log(`اثر انگشت کلید عمومیِ مشتق‌شده از کلید خصوصی: ${fp(privPubDer)}`);
console.log(`اثر انگشت کلید عمومی داخل برنامه:            ${fp(pubDer)}`);
if (privPubDer.equals(pubDer)) console.log('✅ یکی هستند؛ می‌توانید آپدیت امضا کنید.');
else { console.log('❌ یکی نیستند؛ این کلید خصوصی مال این کلید عمومی نیست.'); process.exit(2); }
