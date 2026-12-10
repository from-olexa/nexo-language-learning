import { Router } from 'express';
import { pool } from './db.js';

// Dexie tables that are synced. Anything else is rejected.
export const STORES = ['entries', 'grammarPatterns', 'songs', 'writingLog', 'trackerItems', 'libraryItems', 'meta'];
const MAX_OPS = 500;
const MAX_ID_LENGTH = 200;

export const dataRouter = Router();

function requireUser(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'not_logged_in' });
  next();
}

dataRouter.use(requireUser);

// Full snapshot of the user's data, grouped by store.
dataRouter.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'select store, data from records where user_id = $1',
      [req.session.user.id]
    );
    const stores = Object.fromEntries(STORES.map(s => [s, []]));
    for (const row of rows) stores[row.store]?.push(row.data);
    res.json({ stores });
  } catch (err) {
    next(err);
  }
});

function validateOp(op) {
  if (!op || typeof op !== 'object') return 'op must be an object';
  if (!STORES.includes(op.store)) return `unknown store: ${op.store}`;
  if (op.op === 'clear') return null;
  if (typeof op.id !== 'string' || !op.id || op.id.length > MAX_ID_LENGTH) return 'invalid id';
  if (op.op === 'delete') return null;
  if (op.op === 'upsert') {
    if (!op.data || typeof op.data !== 'object' || Array.isArray(op.data)) return 'data must be an object';
    return null;
  }
  return `unknown op: ${op.op}`;
}

// Applies a batch of changes in one transaction, in the order the client sent them.
dataRouter.post('/batch', async (req, res, next) => {
  const ops = req.body?.ops;
  if (!Array.isArray(ops) || ops.length > MAX_OPS) {
    return res.status(400).json({ error: `ops must be an array of at most ${MAX_OPS} items` });
  }
  for (const op of ops) {
    const problem = validateOp(op);
    if (problem) return res.status(400).json({ error: problem });
  }

  const userId = req.session.user.id;
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const op of ops) {
      if (op.op === 'upsert') {
        await client.query(
          `insert into records (user_id, store, id, data, updated_at)
           values ($1, $2, $3, $4, now())
           on conflict (user_id, store, id)
           do update set data = excluded.data, updated_at = now()`,
          [userId, op.store, op.id, op.data]
        );
      } else if (op.op === 'delete') {
        await client.query(
          'delete from records where user_id = $1 and store = $2 and id = $3',
          [userId, op.store, op.id]
        );
      } else if (op.op === 'clear') {
        await client.query(
          'delete from records where user_id = $1 and store = $2',
          [userId, op.store]
        );
      }
    }
    await client.query('commit');
    res.json({ ok: true, applied: ops.length });
  } catch (err) {
    await client.query('rollback').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});
