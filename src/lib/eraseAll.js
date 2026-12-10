import { db } from '../db/database';
import { cloudClear } from './cloudSync';

// What "Erase all data" removes: everything the learner made, here and in the account.
// Settings stay (language, voice, cards per day, colours, name, AI key), so the app keeps working as set up.
const CONTENT = ['entries', 'grammarPatterns', 'songs', 'writingLog', 'trackerItems', 'libraryItems'];
const LOCAL_ONLY = ['books', 'bookProgress']; // imported textbooks never reach the server
const META = ['activity_dates'];                // the streak and activity history
const DRAFTS = ['nexo_writing_draft', 'nexo_book_writing_']; // unsaved texts kept in the browser (prefixes)

export async function eraseAllData() {
  await db.transaction('rw', [...CONTENT, ...LOCAL_ONLY, 'meta'].map(s => db[s]), async () => {
    for (const s of [...CONTENT, ...LOCAL_ONLY]) await db[s].clear();
    await db.meta.bulkDelete(META);
  });
  // clear() also queues a delete per row; this wipes the whole store on the server in one go.
  CONTENT.forEach(cloudClear);
  try {
    Object.keys(localStorage).filter(k => DRAFTS.some(p => k.startsWith(p))).forEach(k => localStorage.removeItem(k));
  } catch { /* storage blocked: nothing to clear */ }
}
