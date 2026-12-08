export function parseTrackerText(text, existing = []) {
  const checkedSet = new Set(existing.filter(i => i.checked).map(i => i.text));
  const items = [];
  let level = '';
  let category = '';
  let order = 0;

  for (const raw of text.split('\n').filter(l => !l.trim().startsWith('```'))) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) {
      level = line.slice(3).trim();
      category = '';
    } else if (line.startsWith('### ')) {
      category = line.slice(4).trim();
    } else if (line.startsWith('- ') && level) {
      const itemText = line.slice(2).trim();
      if (itemText) items.push({
        id: crypto.randomUUID(),
        level,
        category: category || 'General',
        text: itemText,
        checked: checkedSet.has(itemText),
        order: order++,
        date_added: new Date().toISOString(),
        date_checked: null,
      });
    }
  }
  return items;
}
