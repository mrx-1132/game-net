// پاسخ‌دادن به چالشِ دسترسیِ اضطراری مدیریت
// -----------------------------------------
// وقتی در پنجره‌ی ورود برنامه روی «دسترسی اضطراری» کلیک می‌کنید، یک متن «چالش» نمایش داده می‌شود.
// آن متن را عیناً (با کپی/پیست، نه تایپ دستی) به‌عنوان آرگومان اول به این اسکریپت بدهید:
//
//   node scripts/sign-admin-override.mjs "GAMENET-ADMIN-OVERRIDE:....." admin-override-key/private.pem
//
// خروجی یک کد کوتاه است که آن را داخل همان پنجره‌ی برنامه پیست می‌کنید. هر چالش فقط تا ۱۵ دقیقه
// معتبر است و بعد از آن باید دوباره از برنامه یک چالش تازه بگیرید.
import crypto from 'crypto';
import fs from 'fs';

const [, , challenge, keyPath] = process.argv;

if (!challenge || !keyPath) {
  console.error('استفاده: node scripts/sign-admin-override.mjs "<چالش>" <مسیر-private.pem>');
  process.exit(1);
}
if (!challenge.startsWith('GAMENET-ADMIN-OVERRIDE:')) {
  console.error('❌ این متن یک چالشِ معتبرِ دسترسی اضطراری نیست. آن را دقیقاً از برنامه کپی کنید.');
  process.exit(1);
}

let privateKey;
try {
  privateKey = fs.readFileSync(keyPath, 'utf8');
} catch (e) {
  console.error(`❌ فایل کلید خصوصی «${keyPath}» خوانده نشد: ${e.message}`);
  process.exit(1);
}

try {
  const sign = crypto.createSign('SHA256');
  sign.update(challenge, 'utf8');
  sign.end();
  const signature = sign.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' });
  console.log('\n✅ کد دسترسی اضطراری (آن را در برنامه پیست کنید):\n');
  console.log(signature.toString('base64'));
  console.log('\nاین کد فقط تا ۱۵ دقیقه از لحظه‌ی ساختِ چالش در برنامه معتبر است.');
} catch (e) {
  console.error('❌ امضا ناموفق بود. مطمئن شوید فایل کلید خصوصی سالم و درست است: ' + e.message);
  process.exit(1);
}
