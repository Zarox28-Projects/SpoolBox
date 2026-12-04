import { Database } from 'bun:sqlite';

// Deletes every account and session. The next start creates a new admin and prints its password.
const path = Bun.env.DATABASE_PATH || './data/spoolbox.db';

const db = new Database(path, { strict: true });
db.run('PRAGMA foreign_keys = ON');
db.run('PRAGMA busy_timeout = 5000');

const { changes } = db.run('DELETE FROM users');
console.log(`Removed ${changes} account(s). Restart Spoolbox to create a new admin.`);
