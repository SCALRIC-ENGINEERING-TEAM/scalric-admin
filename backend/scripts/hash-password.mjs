import { randomBytes, scrypt } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Usage: npm run hash-password -w backend -- "a password of 12+ characters"');
  process.exit(1);
}
const salt = randomBytes(16);
scrypt(password, salt, 64, { N: 16384, maxmem: 64 * 1024 * 1024 }, (err, key) => {
  if (err) throw err;
  console.log(`scrypt$16384$${salt.toString('base64url')}$${key.toString('base64url')}`);
});
