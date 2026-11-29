import { verifyPassword } from './lib/crypto.ts';
import { createInterface } from 'node:readline/promises';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

const password = await rl.question('Password admin: ');
const hash = await rl.question('Paste password_hash: ');

rl.close();

const ok = await verifyPassword(
  password,
  hash,
  process.env.AUTH_PEPPER
);

console.log(ok ? 'MATCH: password dan pepper cocok' : 'NO MATCH: tidak cocok');