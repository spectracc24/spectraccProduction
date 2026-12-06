// Run: node --experimental-strip-types --no-warnings tests/reviews.unit.test.ts
import { normalizeEmail, newOtp, hashOtp, isOtpShape, maskEmail, cleanText } from '../lib/otp.ts';
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };

ok('email is trimmed and lower-cased', normalizeEmail('  Jane.Doe@Gmail.COM ') === 'jane.doe@gmail.com');
ok('plus-addressing and subdomains are accepted', normalizeEmail('a+b@mail.example.co.id') === 'a+b@mail.example.co.id');
for (const bad of ['', 'nope', 'a@b', '@x.com', 'a@@x.com', 'a b@x.com', '<a>@x.com', 'a@x.com,b@y.com', 'a@x.com;b@y.com', 'x'.repeat(250) + '@x.com'])
  ok(`email rejected: ${JSON.stringify(bad.slice(0, 20))}`, normalizeEmail(bad) === null);
ok('non-string email rejected', normalizeEmail(123) === null && normalizeEmail(null) === null && normalizeEmail({}) === null);

const codes = Array.from({ length: 2000 }, () => newOtp());
ok('every code is exactly 6 digits', codes.every(isOtpShape));
ok('codes are not constant', new Set(codes).size > 1500);
ok('leading zeros are kept (some code starts with 0)', codes.some(c => c.startsWith('0')));
ok('isOtpShape rejects bad input', !isOtpShape('12345') && !isOtpShape('1234567') && !isOtpShape('12a456') && !isOtpShape(123456) && !isOtpShape(' 12345'));

const h = await hashOtp('a@x.com', '123456', 'secret');
ok('otp hash is stable', h === await hashOtp('a@x.com', '123456', 'secret'));
ok('otp hash depends on the code', h !== await hashOtp('a@x.com', '123457', 'secret'));
ok('otp hash is bound to the email', h !== await hashOtp('b@x.com', '123456', 'secret'));
ok('otp hash is keyed by the server secret', h !== await hashOtp('a@x.com', '123456', 'other'));
ok('otp hash does not contain the code', !h.includes('123456') && /^[0-9a-f]{64}$/.test(h));

ok('maskEmail hides most of the address', maskEmail('jane.doe@gmail.com') === 'ja***@gmail.com' && maskEmail('x@y.com') === 'x***@y.com' && maskEmail('bad') === '***');

ok('cleanText: empty -> null', cleanText('   ', 10, false) === null && cleanText(undefined, 10, false) === null && cleanText(null, 10, true) === null);
ok('cleanText: non-string -> invalid', cleanText(5, 10, false) === undefined && cleanText({}, 10, true) === undefined);
ok('cleanText: too long -> invalid', cleanText('x'.repeat(11), 10, false) === undefined);
ok('cleanText: single line collapses whitespace', cleanText('  Rina \n  Putri ', 40, false) === 'Rina Putri');
ok('cleanText: multiline keeps paragraphs, limits blank lines', cleanText('a\r\n\r\n\r\n\r\nb', 100, true) === 'a\n\nb');
ok('cleanText: strips control and bidi-override characters', cleanText('ok\u0000\u202Etext\u200B', 100, false) === 'oktext');
ok('cleanText: HTML is kept as plain text (React escapes it on output)', cleanText('<b>hi</b>', 100, false) === '<b>hi</b>');

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
