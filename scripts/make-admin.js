// Usage: npm run make-admin someone@example.com
import { db } from '../server/db.js';

const email = process.argv[2];
if (!email) {
  console.error('Usage: npm run make-admin someone@example.com');
  process.exit(1);
}

const { changes } = db.prepare('UPDATE users SET is_admin = 1 WHERE email = ?').run(email);
if (!changes) {
  console.error(`No account found for ${email}. Register on the site first, then run this again.`);
  process.exit(1);
}
console.log(`${email} is now an admin.`);
