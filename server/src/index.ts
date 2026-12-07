import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

interface AuthRequest extends Request {
  user?: { id: number; role: string };
}

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function auth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    (req as AuthRequest).user = jwt.verify(token, SECRET) as { id: number; role: string };
    next();
  } catch {
    res.status(401).json({ error: 'unauthorized' });
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/register', (req, res) => {
  const { email, name, password } = req.body ?? {};
  if (!email || !name || !password) return res.status(400).json({ error: 'missing fields' });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const r = db.prepare('INSERT INTO users(email,name,password_hash) VALUES(?,?,?)').run(email, name, hash);
    const id = Number(r.lastInsertRowid);
    res.json({ token: jwt.sign({ id, role: 'user' }, SECRET), user: { id, email, name, role: 'user' } });
  } catch {
    res.status(409).json({ error: 'email already registered' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(email) as any;
  if (!u || !bcrypt.compareSync(password || '', u.password_hash)) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  res.json({
    token: jwt.sign({ id: u.id, role: u.role }, SECRET),
    user: { id: u.id, email: u.email, name: u.name, role: u.role },
  });
});

app.get('/api/me', auth, (req, res) => {
  res.json(db.prepare('SELECT id,email,name,role FROM users WHERE id=?').get((req as AuthRequest).user!.id));
});

app.get('/api/tickets', auth, (_req, res) => {
  res.json(db.prepare(`
    SELECT t.*, cu.name AS created_by_name, au.name AS assigned_to_name
    FROM tickets t
    JOIN users cu ON cu.id = t.created_by
    LEFT JOIN users au ON au.id = t.assigned_to
    ORDER BY t.id DESC`).all());
});

app.post('/api/tickets', auth, (req, res) => {
  const { title, description, priority } = req.body ?? {};
  if (!title) return res.status(400).json({ error: 'title required' });
  const r = db.prepare('INSERT INTO tickets(title,description,priority,created_by) VALUES(?,?,?,?)')
    .run(title, description || '', priority || 'medium', (req as AuthRequest).user!.id);
  res.json(db.prepare('SELECT * FROM tickets WHERE id=?').get(Number(r.lastInsertRowid)));
});

app.get('/api/tickets/:id', auth, (req, res) => {
  const t = db.prepare('SELECT * FROM tickets WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  const comments = db.prepare(
    'SELECT c.*, u.name AS user_name FROM comments c JOIN users u ON u.id=c.user_id WHERE ticket_id=? ORDER BY c.id'
  ).all(req.params.id);
  res.json({ ...t, comments });
});

app.patch('/api/tickets/:id', auth, (req, res) => {
  const t = db.prepare('SELECT * FROM tickets WHERE id=?').get(req.params.id) as any;
  if (!t) return res.status(404).json({ error: 'not found' });
  const { status, priority, assigned_to } = req.body ?? {};
  db.prepare('UPDATE tickets SET status=?, priority=?, assigned_to=? WHERE id=?')
    .run(status ?? t.status, priority ?? t.priority, assigned_to ?? t.assigned_to, req.params.id);
  res.json(db.prepare('SELECT * FROM tickets WHERE id=?').get(req.params.id));
});

app.post('/api/tickets/:id/comments', auth, (req, res) => {
  const { body } = req.body ?? {};
  if (!body) return res.status(400).json({ error: 'body required' });
  db.prepare('INSERT INTO comments(ticket_id,user_id,body) VALUES(?,?,?)')
    .run(req.params.id, (req as AuthRequest).user!.id, body);
  res.status(201).json({ ok: true });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => console.log(`Help Desk API on http://localhost:${PORT}`));
