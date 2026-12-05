// ساخت و امضای manifest.json برای فایل‌های exe ای که از قبل ساخته شده‌اند
// (برخلاف scripts/release.mjs که خودش exe می‌سازد، این اسکریپت فقط فایل‌های آماده را می‌خواند و امضا می‌کند)
//   node scripts/generate-manifest.mjs <نسخه> "<توضیحات>" [پوشه‌ی exe؛ پیش‌فرض dist-electron]
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const die = (msg) => { console.error(`❌ ${msg}`); process.exit(1); };

const [version, notesArg, distDirArg] = process.argv.slice(2);
if (!version) die('نسخه داده نشده. مثال: node scripts/generate-manifest.mjs 2.0.22 "رفع اشکال"');
const notes = (notesArg || '').slice(0, 500);
const distDir = path.resolve(root, distDirArg || 'dist-electron');

const privFile = path.join(root, 'update-signing', 'update-private.pem');
const pubFile = path.join(root, 'electron', 'update-public.pem');
if (!fs.existsSync(privFile)) die(`کلید خصوصی پیدا نشد: ${privFile}`);
if (!fs.existsSync(pubFile)) die(`کلید عمومی پیدا نشد: ${pubFile}`);

const privateKey = crypto.createPrivateKey(fs.readFileSync(privFile, 'utf8'));
const pubDer = crypto.createPublicKey(fs.readFileSync(pubFile, 'utf8')).export({ type: 'spki', format: 'der' });
if (!crypto.createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).equals(pubDer)) {
  die('کلید خصوصی با electron/update-public.pem یکی نیست.');
}

const files = {};
for (const arch of ['x64', 'ia32']) {
  const name = `GameNet-Manager-Setup-${version}-${arch}.exe`;
  const filePath = path.join(distDir, name);
  if (!fs.existsSync(filePath)) die(`فایل «${name}» در «${distDir}» پیدا نشد. اول باید exe ساخته شود.`);
  const buf = fs.readFileSync(filePath);
  files[arch] = { name, size: buf.length, sha512: crypto.createHash('sha512').update(buf).digest('base64') };
}

const manifest = JSON.stringify({ app: 'gamenet-manager', version, date: new Date().toISOString(), notes, files }, null, 2);
fs.writeFileSync(path.join(distDir, 'manifest.json'), manifest);
fs.writeFileSync(path.join(distDir, 'manifest.sig'), crypto.sign(null, Buffer.from(manifest, 'utf8'), privateKey).toString('base64'));

console.log(`✅ manifest.json و manifest.sig برای نسخه‌ی ${version} در «${distDir}» ساخته و امضا شدند.`);
