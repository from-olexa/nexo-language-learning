import { useState, useMemo } from 'react';

// Search, filters and sorting for the word list; shared by the current and the new Words screens.
// todayIds: words in today's set; initialFilter: 'today' when Words is opened from Today.
export function useWordFilters(topLevel, childrenByParent, todayIds = new Set(), initialFilter = 'all') {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter); // 'all' | 'today' | 'weak' | 'duplicate'
  const [statuses, setStatuses] = useState([]);             // several statuses at once; empty = every status
  const toggleStatus = (s) => setStatuses(cur => (cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s]));
  const [posFilter, setPosFilter] = useState('all');
  const [formalityFilter, setFormalityFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const allTags = useMemo(() => {
    const set = new Set();
    topLevel.forEach(e => (e.tags || []).forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [topLevel]);

  const hangulCounts = useMemo(() => {
    const counts = new Map();
    topLevel.forEach(e => counts.set(e.hangul, (counts.get(e.hangul) || 0) + 1));
    return counts;
  }, [topLevel]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    let out = topLevel.filter(e => {
      if (statusFilter === 'today') { if (!todayIds.has(e.id)) return false; }
      else if (statusFilter === 'weak') { if (!((e.miss_count || 0) >= 3 && e.status !== 'mastered')) return false; }
      else if (statusFilter === 'duplicate') { if ((hangulCounts.get(e.hangul) || 0) <= 1) return false; }
      else if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (statuses.length && !statuses.includes(e.status)) return false;
      if (posFilter !== 'all' && e.part_of_speech !== posFilter) return false;
      if (formalityFilter !== 'all' && e.formality !== formalityFilter) return false;
      if (tagFilter !== 'all' && !(e.tags || []).includes(tagFilter)) return false;
      if (!qq) return true;
      const children = childrenByParent[e.id] || [];
      const matchSelf = e.hangul.toLowerCase().includes(qq) || e.meaning.toLowerCase().includes(qq) || (e.tags || []).some(t => t.toLowerCase().includes(qq)) || (e.notes || '').toLowerCase().includes(qq);
      const matchChild = children.some(c => c.hangul.toLowerCase().includes(qq) || c.meaning.toLowerCase().includes(qq));
      return matchSelf || matchChild;
    });
    if (sortBy === 'recent') out.sort((a, b) => new Date(b.date_added) - new Date(a.date_added));
    if (sortBy === 'oldest') out.sort((a, b) => new Date(a.date_added) - new Date(b.date_added));
    if (sortBy === 'hangul') out.sort((a, b) => a.hangul.localeCompare(b.hangul, 'ko'));
    if (sortBy === 'due') out.sort((a, b) => new Date(a.srs_next_due) - new Date(b.srs_next_due));
    if (statusFilter === 'duplicate') out.sort((a, b) => a.hangul.localeCompare(b.hangul, 'ko'));
    return out;
  }, [topLevel, childrenByParent, todayIds, q, statusFilter, statuses, posFilter, formalityFilter, tagFilter, sortBy]);

  const activeFilterCount = [statusFilter, posFilter, formalityFilter, tagFilter].filter(v => v !== 'all').length + (statuses.length ? 1 : 0);
  const clearFilters = () => { setStatusFilter('all'); setStatuses([]); setPosFilter('all'); setFormalityFilter('all'); setTagFilter('all'); };

  return {
    q, setQ, statusFilter, setStatusFilter, statuses, setStatuses, toggleStatus, posFilter, setPosFilter, formalityFilter, setFormalityFilter,
    tagFilter, setTagFilter, sortBy, setSortBy, allTags, hangulCounts, filtered, activeFilterCount, clearFilters,
  };
}
