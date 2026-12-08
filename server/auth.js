import crypto from 'node:crypto';
import { Router } from 'express';
import { pool } from './db.js';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

// PUBLIC_URL is the address users open, e.g. https://nexo-xxxx.up.railway.app
// (or http://localhost:5173 in development). It must match the redirect URI registered in Google Cloud.
function publicUrl() {
  const url = process.env.PUBLIC_URL;
  if (!url) throw new Error('PUBLIC_URL is not set');
  return url.replace(/\/$/, '');
}

export const authRouter = Router();

authRouter.get('/google', (req, res) => {
  const state = crypto.randomBytes(24).toString('hex');
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: `${publicUrl()}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  res.redirect(`${GOOGLE_AUTH_URL}?${params}`);
});

authRouter.get('/google/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const fail = (reason) => res.redirect(`${publicUrl()}/?auth_error=${encodeURIComponent(reason)}`);

  if (error) return fail(String(error));
  if (!code || !state || state !== req.session.oauthState) return fail('state');
  delete req.session.oauthState;

  try {
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${publicUrl()}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) return fail('token');
    const { access_token } = await tokenRes.json();

    const infoRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!infoRes.ok) return fail('userinfo');
    const info = await infoRes.json();
    if (!info.sub || !info.email_verified) return fail('unverified');

    const user = { id: info.sub, email: info.email, name: info.name ?? '', picture: info.picture ?? '' };
    await pool.query(
      `insert into users (id, email, name, picture, last_login)
       values ($1, $2, $3, $4, now())
       on conflict (id) do update set email = excluded.email, name = excluded.name,
         picture = excluded.picture, last_login = now()`,
      [user.id, user.email, user.name, user.picture]
    );

    req.session.user = user;
    req.session.save((err) => (err ? fail('session') : res.redirect(`${publicUrl()}/`)));
  } catch (err) {
    console.error('[auth] google callback failed:', err);
    fail('server');
  }
});

authRouter.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'not_logged_in' });
  res.json({ user: req.session.user });
});

authRouter.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('nexo.sid');
    res.status(204).end();
  });
});
