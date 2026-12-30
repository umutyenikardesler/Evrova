// Apple/Google mağaza incelemesi için e-posta/şifre ile giriş yapılabilen bir test hesabı oluşturur.
//   node scripts/create-review-account.mjs
// Firebase Auth'ta kullanıcıyı oluşturur (e-posta doğrulanmış sayılır), bilgileri
// app-review-account.json dosyasına yazar (git'e girmez — bkz. .gitignore).
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

initializeApp({ credential: cert(JSON.parse(readFileSync('./serviceAccount.json', 'utf8'))) });
const auth = getAuth();

const EMAIL = 'app-review@mobirota.com';
const password = randomBytes(9).toString('base64').replace(/[+/=]/g, (c) => ({ '+': '8', '/': '9', '=': '7' })[c]);

let user;
try {
  user = await auth.getUserByEmail(EMAIL);
  await auth.updateUser(user.uid, { password, emailVerified: true, disabled: false });
  console.log('Mevcut hesabın şifresi yenilendi:', EMAIL);
} catch (e) {
  if (e.code !== 'auth/user-not-found') throw e;
  user = await auth.createUser({ email: EMAIL, password, emailVerified: true, displayName: 'App Review' });
  console.log('Yeni hesap oluşturuldu:', EMAIL);
}

writeFileSync('app-review-account.json', JSON.stringify({ email: EMAIL, password, uid: user.uid, note: 'Apple/Google mağaza incelemesi için demo hesabı. App Store Connect > App Review Information > Sign-In Required alanına girilir.' }, null, 2) + '\n');
console.log('Bilgiler app-review-account.json dosyasına yazıldı. uid:', user.uid);
