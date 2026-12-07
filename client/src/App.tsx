import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, type Ticket, type User, type Comment } from './api';

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
const LABEL: Record<string, string> = {
  open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      try { if (localStorage.getItem('hd_token')) setUser(await api.me()); } catch { /* token invalid */ }
      setBooting(false);
    })();
  }, []);

  if (booting) return <div className="center">Loading…</div>;
  if (!user) return <Auth onAuth={setUser} />;
  return <Board user={user} onLogout={() => { localStorage.removeItem('hd_token'); setUser(null); }} />;
}

function Auth({ onAuth }: { onAuth: (u: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('agent@demo.io');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      const r = mode === 'login' ? await api.login(email, password) : await api.register(email, name, password);
      localStorage.setItem('hd_token', r.token);
      onAuth(r.user);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <h1>🎫 Help Desk</h1>
        <p className="muted">{mode === 'login' ? 'Sign in to your account' : 'Create an account'}</p>
        {mode === 'register' && (
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <div className="err">{err}</div>}
        <button className="primary" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'}
        </button>
        <p className="hint">Demo login: agent@demo.io / demo1234</p>
      </form>
    </div>
  );
}

function Board({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  async function load() { setTickets(await api.tickets()); }
  useEffect(() => { void load(); }, []);

  return (
    <div className="appwrap">
      <header className="top">
        <div className="brand">🎫 Help Desk</div>
        <div className="sp" />
        <span className="muted">{user.name} · {user.role}</span>
        <button onClick={() => setCreating(true)} className="primary">+ New ticket</button>
        <button onClick={onLogout} className="ghost">Log out</button>
      </header>

      <div className="board">
        {STATUSES.map((s) => (
          <div className="col" key={s}>
            <h3>{LABEL[s]} <span className="n">{tickets.filter((t) => t.status === s).length}</span></h3>
            {tickets.filter((t) => t.status === s).map((t) => (
              <div key={t.id} className="ticket" onClick={() => setOpen(t.id)}>
                <span className={`pri ${t.priority}`}>{t.priority}</span>
                <div className="tt">{t.title}</div>
                <div className="muted sm">#{t.id} · {t.created_by_name}</div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {open !== null && <TicketModal id={open} onClose={() => { setOpen(null); void load(); }} />}
      {creating && <NewTicket onClose={() => { setCreating(false); void load(); }} />}
    </div>
  );
}

function NewTicket({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  async function submit(e: FormEvent) {
    e.preventDefault();
    await api.createTicket({ title, description, priority });
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit}>
        <h2>New ticket</h2>
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea placeholder="Describe the issue" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button className="primary" type="submit">Create ticket</button>
      </form>
    </Modal>
  );
}

function TicketModal({ id, onClose }: { id: number; onClose: () => void }) {
  const [t, setT] = useState<Ticket | null>(null);
  const [body, setBody] = useState('');

  async function load() { setT(await api.ticket(id)); }
  useEffect(() => { void load(); }, [id]);

  if (!t) return <Modal onClose={onClose}><p>Loading…</p></Modal>;

  async function setStatus(s: string) { await api.updateTicket(id, { status: s }); void load(); }
  async function comment(e: FormEvent) {
    e.preventDefault();
    if (!body) return;
    await api.addComment(id, body);
    setBody('');
    void load();
  }

  return (
    <Modal onClose={onClose}>
      <div className="row"><span className={`pri ${t.priority}`}>{t.priority}</span><h2 style={{ margin: 0 }}>{t.title}</h2></div>
      <p className="muted sm">#{t.id}</p>
      <p>{t.description}</p>
      <div className="statusrow">
        {STATUSES.map((s) => (
          <button key={s} className={t.status === s ? 'primary' : 'ghost'} onClick={() => void setStatus(s)}>{LABEL[s]}</button>
        ))}
      </div>
      <h4>Comments</h4>
      {(t.comments || []).map((c: Comment) => (
        <div className="cmt" key={c.id}><b>{c.user_name}</b> <span className="muted sm">{c.created_at}</span><div>{c.body}</div></div>
      ))}
      {(t.comments || []).length === 0 && <p className="muted sm">No comments yet.</p>}
      <form onSubmit={comment} className="row">
        <input placeholder="Add a comment" value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="primary" type="submit">Send</button>
      </form>
    </Modal>
  );
}

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={onClose}>✕</button>
        {children}
      </div>
    </div>
  );
}
