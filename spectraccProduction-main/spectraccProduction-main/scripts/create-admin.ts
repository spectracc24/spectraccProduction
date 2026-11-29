// Creates (or resets) the admin account and enrols two-factor authentication. Nothing secret is stored in plain text:
//   node --experimental-strip-types --no-warnings scripts/create-admin.ts --email you@example.org [--dev] [--out seed/admin.sql] [--json file]
// Needs AUTH_SECRET and AUTH_PEPPER in the environment (or --dev to read .dev.vars). They must be the SAME values the Worker uses.
// The password comes from ADMIN_PASSWORD (min 14 chars) or is generated. Everything secret is printed once, here, and never again.
import fs from 'node:fs';
import { hashPassword, encryptSecret, newTotpSecret, newRecoveryCode, hashRecovery, randomToken } from '../lib/crypto.ts';

const arg = (n: string) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : undefined; };
if (process.argv.includes('--dev') && fs.existsSync('.dev.vars')) for (const l of fs.readFileSync('.dev.vars', 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=([^#\s]*)/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }
const email = (arg('email') || '').trim().toLowerCase(), out = arg('out') || 'seed/admin.sql';
const { AUTH_SECRET, AUTH_PEPPER } = process.env;
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error('Give a valid --email'); process.exit(1); }
if (!AUTH_SECRET || !AUTH_PEPPER || AUTH_SECRET.length < 24 || AUTH_PEPPER.length < 24) { console.error('AUTH_SECRET and AUTH_PEPPER must be set (24+ characters each).'); process.exit(1); }
const generated = !process.env.ADMIN_PASSWORD, password = process.env.ADMIN_PASSWORD || randomToken(15);
if (password.length < 14) { console.error('ADMIN_PASSWORD must be at least 14 characters.'); process.exit(1); }

const totp = newTotpSecret(), codes = Array.from({ length: 8 }, newRecoveryCode);
const q = (s: string) => "'" + s.replace(/'/g, "''") + "'";
const sql = `INSERT INTO admin_users (email,password_hash,totp_secret_enc,totp_enabled,recovery_codes,totp_last_step)
VALUES (${q(email)},${q(await hashPassword(password, AUTH_PEPPER))},${q(await encryptSecret(totp, AUTH_SECRET))},1,${q(JSON.stringify(await Promise.all(codes.map(hashRecovery))))},0)
ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,totp_secret_enc=excluded.totp_secret_enc,totp_enabled=1,recovery_codes=excluded.recovery_codes,totp_last_step=0;
DELETE FROM sessions WHERE user_id=(SELECT id FROM admin_users WHERE email=${q(email)});
`;
fs.mkdirSync('seed', { recursive: true }); fs.writeFileSync(out, sql);
const uri = `otpauth://totp/Spectra%20CC:${encodeURIComponent(email)}?secret=${totp}&issuer=Spectra%20CC&algorithm=SHA1&digits=6&period=30`;
console.log(`\nAdmin: ${email}\n${generated ? 'Generated password (shown once): ' + password : 'Password: taken from ADMIN_PASSWORD'}\n\nAuthenticator app: add the account with this setup key (type: time-based)\n  ${totp}\nor open this link on the phone:\n  ${uri}\n\nRecovery codes (each works once; store them offline):\n${codes.map(c => '  ' + c).join('\n')}\n\nSQL written to ${out} (contains only hashes / encrypted values).\nApply it:  npx wrangler d1 execute spectracc --remote --file=${out}     (use --local for development)\nThen delete ${out} and clear your terminal history/scrollback.`);
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify({ email, password, totp, codes }));
