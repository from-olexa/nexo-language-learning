import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool, initSchema } from './db.js';
import { authRouter } from './auth.js';
import { dataRouter } from './data.js';
import { songsRouter } from './songs.js';

const here = path.dirname(fileURLToPath(import.meta.url));
// DIST_DIR lets local tests serve a build from another folder; production uses dist/.
const distDir = process.env.DIST_DIR || path.join(here, '..', 'dist');
const PgSession = connectPgSimple(session);

for (const name of ['DATABASE_URL', 'SESSION_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'PUBLIC_URL']) {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const app = express();
app.set('trust proxy', 1); // Railway terminates TLS in front of the app
app.use(express.json({ limit: '20mb' }));
app.use(session({
  store: new PgSession({ pool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  name: 'nexo.sid',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.PUBLIC_URL.startsWith('https://'),
    maxAge: 30 * 24 * 60 * 60 * 1000,
  },
}));

app.use('/api/auth', authRouter);
app.use('/api/data', dataRouter);
app.use('/api/songs', songsRouter);
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

app.use(express.static(distDir, { index: 'index.html' }));
// Single-page app: any other GET returns index.html (the app uses hash routing).
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(distDir, 'index.html'), (err) => err && next(err));
});

app.use((err, req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ error: 'server_error' });
});

const port = Number(process.env.PORT) || 3000;

initSchema()
  .then(() => app.listen(port, '0.0.0.0', () => console.log(`Nexo listening on port ${port}`)))
  .catch((err) => {
    console.error('Failed to initialise database schema:', err);
    process.exit(1);
  });
