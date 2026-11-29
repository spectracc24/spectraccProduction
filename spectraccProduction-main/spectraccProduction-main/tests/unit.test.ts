// Run: node --experimental-strip-types tests/unit.test.ts
import { hashPassword, verifyPassword, dummyVerify, encryptSecret, decryptSecret, base32Encode, base32Decode, hotp, verifyTotp, newTotpSecret, newRecoveryCode, hashRecovery, b64u, PBKDF2_ITERATIONS } from '../lib/crypto.ts';
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };

// RFC 6238 appendix B, SHA-1, secret "12345678901234567890": T=59s -> 94287082 (8 digits); T=1111111109 -> 07081804
const rfc = new TextEncoder().encode('12345678901234567890');
ok('RFC 6238 vector, T=59 (8 digits)', await hotp(rfc, Math.floor(59 / 30), 8) === '94287082');
ok('RFC 6238 vector, T=1111111109 (8 digits)', await hotp(rfc, Math.floor(1111111109 / 30), 8) === '07081804');
ok('base32 matches RFC 4648 ("foobar")', base32Encode(new TextEncoder().encode('foobar')) === 'MZXW6YTBOI');
ok('base32 roundtrip', new TextDecoder().decode(base32Decode('MZXW6YTBOI')) === 'foobar');

const sec = newTotpSecret(), now = 1_700_000_000_000, step = Math.floor(now / 30000);
const code = await hotp(base32Decode(sec), step);
ok('TOTP accepts the current code', await verifyTotp(sec, code, now, 0) === step);
ok('TOTP accepts the previous step (clock drift)', await verifyTotp(sec, await hotp(base32Decode(sec), step - 1), now, 0) === step - 1);
ok('TOTP rejects a code two steps old', await verifyTotp(sec, await hotp(base32Decode(sec), step - 2), now, 0) === null);
ok('TOTP rejects replay of the same step', await verifyTotp(sec, code, now, step) === null);
ok('TOTP rejects wrong code', await verifyTotp(sec, code === '000000' ? '000001' : '000000', now, 0) === null);
ok('TOTP rejects non-numeric input', await verifyTotp(sec, '12ab56', now, 0) === null);

const h = await hashPassword('correct horse battery staple', 'pepper-1');
ok('hash format and iteration ceiling', h.startsWith(`pbkdf2-sha256$${PBKDF2_ITERATIONS}$`) && PBKDF2_ITERATIONS <= 100000);
ok('password verifies', await verifyPassword('correct horse battery staple', h, 'pepper-1'));
ok('wrong password fails', !(await verifyPassword('wrong', h, 'pepper-1')));
ok('wrong pepper fails (database alone is not enough)', !(await verifyPassword('correct horse battery staple', h, 'pepper-2')));
ok('hash with >100000 iterations is refused', !(await verifyPassword('x', h.replace(`$${PBKDF2_ITERATIONS}$`, '$600000$'), 'pepper-1')));
ok('malformed hash is refused', !(await verifyPassword('x', 'garbage', 'p')));
ok('two hashes of one password differ (random salt)', h !== await hashPassword('correct horse battery staple', 'pepper-1'));
ok('dummyVerify returns false', (await dummyVerify('x', 'p')) === false);

const blob = await encryptSecret(sec, 'secret-A');
ok('TOTP secret encrypts and decrypts', await decryptSecret(blob, 'secret-A') === sec);
ok('decrypt with wrong key fails', await decryptSecret(blob, 'secret-B').then(() => false, () => true));
const parts = blob.split('.'), ct = b64u.dec(parts[2]); ct[0] ^= 1;
ok('tampered ciphertext fails (GCM)', await decryptSecret(`v1.${parts[1]}.${b64u.enc(ct)}`, 'secret-A').then(() => false, () => true));

const rc = newRecoveryCode();
ok('recovery code format XXXXX-XXXXX', /^[A-Z2-7]{5}-[A-Z2-7]{5}$/.test(rc));
ok('recovery hash ignores case and dashes', await hashRecovery(rc) === await hashRecovery(rc.toLowerCase().replace('-', ' ')));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
