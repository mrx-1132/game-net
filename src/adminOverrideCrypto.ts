// دسترسی اضطراری به مدیریت (Admin Override)
// -----------------------------------------------------------------------
// اگر رمز عبور مدیریت (یا همه‌ی اپراتورها) فراموش یا گم شود، این راه یک «درِ پشتیِ» ثابت
// و همیشگی نیست؛ هر بار یک چالش تصادفیِ تازه ساخته می‌شود و فقط با کلید خصوصیِ جداگانه‌ای
// که صرفاً پیش خودتان است (نه داخل برنامه، نه در گیت‌هاب) می‌توان به آن پاسخ درست داد.
// این کلید از کلید بازیابیِ بکاپ (backupCrypto.ts) کاملاً جداست.
//
// ساخت کلید جدید: node scripts/generate-admin-override-keypair.mjs
// پاسخ‌دادن به یک چالش:  node scripts/sign-admin-override.mjs "<چالش>" <private.pem>
const OVERRIDE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEs+js2JjQQRv88PyCL4DMjurkcDMQ
8KjcS/BQNMIXz5Gu4ucmtUHrYsnq4Xz0EvxCfLVV4vjB+MgRBZRDjhWnkA==
-----END PUBLIC KEY-----`;

const CHALLENGE_PREFIX = 'GAMENET-ADMIN-OVERRIDE';
/** مدت اعتبار یک چالش؛ بعد از این مدت همان چالش دیگر پذیرفته نمی‌شود (باید دوباره تولید شود). */
const CHALLENGE_TTL_MS = 15 * 60 * 1000;

const toBase64 = (bytes: Uint8Array): string => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

const fromBase64 = (b64: string): Uint8Array => {
  const cleaned = b64.trim().replace(/[\s\r\n]/g, '');
  const bin = atob(cleaned);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const pemToArrayBuffer = (pem: string): ArrayBuffer => {
  const b64 = pem.replace(/-----BEGIN PUBLIC KEY-----/, '').replace(/-----END PUBLIC KEY-----/, '').replace(/\s+/g, '');
  return fromBase64(b64).buffer as ArrayBuffer;
};

let _pubKeyPromise: Promise<CryptoKey> | null = null;
const getPublicKey = (): Promise<CryptoKey> => {
  if (!_pubKeyPromise) {
    _pubKeyPromise = globalThis.crypto.subtle.importKey(
      'spki',
      pemToArrayBuffer(OVERRIDE_PUBLIC_KEY_PEM),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
  }
  return _pubKeyPromise;
};

/** یک چالش تصادفیِ تازه برای یک‌بار استفاده می‌سازد. چیزی محرمانه نیست؛ فقط باید عیناً کپی/پیست شود. */
export function generateOverrideChallenge(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(12));
  const nonce = toBase64(randomBytes).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c] as string));
  return `${CHALLENGE_PREFIX}:${Date.now()}:${nonce}`;
}

function challengeExpired(challenge: string): boolean {
  const parts = challenge.split(':');
  const ts = Number(parts[1]);
  if (!Number.isFinite(ts)) return true;
  return Date.now() - ts > CHALLENGE_TTL_MS;
}

/** کدی که از scripts/sign-admin-override.mjs گرفته‌اید را در برابر همان چالش نمایش‌داده‌شده بررسی می‌کند. */
export async function verifyOverrideCode(challenge: string, codeBase64: string): Promise<boolean> {
  const trimmedCode = (codeBase64 || '').trim();
  if (!challenge?.startsWith(CHALLENGE_PREFIX + ':') || !trimmedCode) return false;
  if (challengeExpired(challenge)) return false;
  try {
    const sig = fromBase64(trimmedCode);
    if (sig.length !== 64) return false; // امضای خام ECDSA P-256 همیشه ۶۴ بایت است
    const pub = await getPublicKey();
    return await globalThis.crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pub,
      sig,
      new TextEncoder().encode(challenge)
    );
  } catch {
    return false;
  }
}
