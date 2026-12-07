// node:sqlite is a built-in SQLite module (Node 22.5+). No native dependency to compile.
// @ts-ignore - types ship with recent @types/node; ignore if the local version lacks them.
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
export const db = new DatabaseSync(path.join(dir, '..', 'helpdesk.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    priority TEXT NOT NULL DEFAULT 'medium',
    created_by INTEGER NOT NULL,
    assigned_to INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Seed demo accounts + sample tickets on first run.
const { n } = db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
if (n === 0) {
  const addUser = db.prepare('INSERT INTO users(email,name,password_hash,role) VALUES(?,?,?,?)');
  addUser.run('agent@demo.io', 'Demo Agent', bcrypt.hashSync('demo1234', 10), 'agent');
  addUser.run('user@demo.io', 'Demo User', bcrypt.hashSync('demo1234', 10), 'user');
  const addTicket = db.prepare(
    'INSERT INTO tickets(title,description,status,priority,created_by) VALUES(?,?,?,?,?)'
  );
  addTicket.run('Cannot log in to email', 'User gets "invalid password" on Outlook.', 'open', 'high', 2);
  addTicket.run('Printer offline', 'Front-desk printer not responding.', 'in_progress', 'medium', 2);
  addTicket.run('Request a second monitor', 'Second monitor for workstation 14.', 'open', 'low', 2);
  addTicket.run('VPN keeps disconnecting', 'Drops every ~10 minutes on home network.', 'resolved', 'medium', 2);
}
