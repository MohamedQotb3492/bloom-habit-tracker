import { useCallback, useEffect, useState } from 'react';
import { api, getToken, getUser, onUnauthorized, signOut } from './api.js';

const NAV = [
  ['today', 'Today', '✳'], ['goals', 'Goals', '◎'], ['habits', 'Habits', '✓'],
  ['friends', 'Friends', '♧'], ['badges', 'Badges', '♙'], ['profile', 'Profile', '♙'],
];
const KEY = 'bloom-local-state';

const pad2 = (n) => String(n).padStart(2, '0');
// Calendar days use the browser's local time zone (matches the server's Africa/Cairo day for Egypt).
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const offsetIso = (offsetDays) => {
  const d = new Date(`${todayIso()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

const defaultMilestones = [
  { id: 1, requiredStreak: 3, name: '3-Day Streak', description: 'Checked in 3 days in a row.' },
  { id: 2, requiredStreak: 7, name: '1-Week Streak', description: 'Checked in 7 days in a row.' },
  { id: 3, requiredStreak: 30, name: '30-Day Streak', description: 'Checked in 30 days in a row.' },
  { id: 4, requiredStreak: 90, name: '90-Day Streak', description: 'Checked in 90 days in a row.' },
  { id: 5, requiredStreak: 180, name: '180-Day Streak', description: 'Checked in 180 days in a row.' },
  { id: 6, requiredStreak: 360, name: '360-Day Streak', description: 'Checked in 360 days in a row.' },
  { id: 7, requiredStreak: 720, name: '720-Day Streak', description: 'Checked in 720 days in a row.' },
  { id: 8, requiredStreak: 1000, name: '1000-Day Streak', description: 'Checked in 1000 days in a row.' },
];

const sampleGoals = [
  { id: 'demo-1', title: 'Body & Energy', description: 'Take care of your body and find a little more energy each day.', priority: 'High', visibility: 'View', createdAt: '2026-11-17T00:00:00Z' },
  { id: 'demo-2', title: 'Quiet Mind', description: 'Make space to learn, reflect, and let your mind slow down.', priority: 'Medium', visibility: 'Private', createdAt: '2026-11-18T00:00:00Z' },
  { id: 'demo-3', title: 'Craft', description: 'Practice something creative, one small session at a time.', priority: 'High', visibility: 'Shared', createdAt: '2026-11-20T00:00:00Z' },
  { id: 'demo-4', title: 'Savings Season', description: 'Build a steady, thoughtful relationship with money.', priority: 'Low', visibility: 'View', createdAt: '2026-11-23T00:00:00Z' },
];

const sampleCategories = [
  { id: 'demo-health', name: 'Health' },
  { id: 'demo-mind', name: 'Mind' },
  { id: 'demo-learning', name: 'Learning' },
  { id: 'demo-finance', name: 'Finance' },
];

const sampleFriends = [
  { friendshipId: 'demo-f1', id: 'demo-u1', name: 'Maya Samir', username: 'maya.s', visibleGoals: 3, since: '2026-11-18T00:00:00Z' },
  { friendshipId: 'demo-f2', id: 'demo-u2', name: 'Karim Fahy', username: 'karim.f', visibleGoals: 2, since: '2026-11-20T00:00:00Z' },
  { friendshipId: 'demo-f3', id: 'demo-u3', name: 'Dina Mostafa', username: 'dina_m', visibleGoals: 1, since: '2026-11-25T00:00:00Z' },
];

const sampleIncomingRequests = [
  { id: 'demo-r1', requester: { id: 'demo-u4', name: 'Noor Hassan', username: 'noor.h' }, createdAt: '2026-12-01T00:00:00Z' },
  { id: 'demo-r2', requester: { id: 'demo-u5', name: 'Yusuf Adel', username: 'yusuf_a' }, createdAt: '2026-12-03T00:00:00Z' },
];

const sampleHabits = [
  { id: 'walk', goalId: 'demo-1', goalTitle: 'Body & Energy', categoryId: 'demo-health', categoryName: 'Health', title: 'Morning walk', description: '20 minutes outside', type: 'Completed', unit: null, targetCount: null, priority: 'High', startDate: '2026-11-17', isActive: true, checkedInToday: true, todayAmount: null, todayNote: null, checkedInYesterday: true, yesterdayAmount: null, yesterdayNote: null, currentStreak: 12, longestStreak: 12, lastCheckInDate: todayIso() },
  { id: 'water', goalId: 'demo-1', goalTitle: 'Body & Energy', categoryId: 'demo-health', categoryName: 'Health', title: 'Drink water', description: '', type: 'Amount', unit: 'glasses', targetCount: 8, priority: 'Medium', startDate: '2026-11-17', isActive: true, checkedInToday: true, todayAmount: 6, todayNote: null, checkedInYesterday: true, yesterdayAmount: 8, yesterdayNote: null, currentStreak: 9, longestStreak: 14, lastCheckInDate: todayIso() },
  { id: 'stretch', goalId: 'demo-1', goalTitle: 'Body & Energy', categoryId: 'demo-health', categoryName: 'Health', title: 'Stretch for 10 minutes', description: '', type: 'Completed', unit: null, targetCount: null, priority: 'Low', startDate: '2026-11-20', isActive: true, checkedInToday: false, todayAmount: null, todayNote: null, checkedInYesterday: true, yesterdayAmount: null, yesterdayNote: null, currentStreak: 3, longestStreak: 5, lastCheckInDate: offsetIso(-1) },
  { id: 'read', goalId: 'demo-2', goalTitle: 'Quiet Mind', categoryId: 'demo-mind', categoryName: 'Mind', title: 'Read 30 pages', description: '', type: 'Amount', unit: 'pages', targetCount: 30, priority: 'Medium', startDate: '2026-11-18', isActive: true, checkedInToday: false, todayAmount: null, todayNote: null, checkedInYesterday: true, yesterdayAmount: 30, yesterdayNote: null, currentStreak: 5, longestStreak: 9, lastCheckInDate: offsetIso(-1) },
  { id: 'journal', goalId: 'demo-2', goalTitle: 'Quiet Mind', categoryId: 'demo-mind', categoryName: 'Mind', title: 'Evening journal', description: '', type: 'Completed', unit: null, targetCount: null, priority: 'Medium', startDate: '2026-11-18', isActive: true, checkedInToday: true, todayAmount: null, todayNote: null, checkedInYesterday: true, yesterdayAmount: null, yesterdayNote: null, currentStreak: 12, longestStreak: 12, lastCheckInDate: todayIso() },
  { id: 'guitar', goalId: 'demo-3', goalTitle: 'Craft', categoryId: 'demo-learning', categoryName: 'Learning', title: 'Practice guitar', description: '', type: 'Amount', unit: 'minutes', targetCount: 20, priority: 'High', startDate: '2026-11-20', isActive: true, checkedInToday: false, todayAmount: null, todayNote: null, checkedInYesterday: false, yesterdayAmount: null, yesterdayNote: null, currentStreak: 0, longestStreak: 4, lastCheckInDate: null },
];

function readLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
  catch { return {}; }
}

function formatShortDate(value) {
  if (!value) return '';
  const d = value.length === 10 ? new Date(`${value}T00:00:00Z`) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: value.length === 10 ? 'UTC' : undefined });
}

function visibilityLabel(visibility) {
  if (visibility === 'Private') return '⌑ Private';
  if (visibility === 'Shared') return '✎ Shared with friends';
  return '◉ Friends can view';
}

function visibilitySubtext(visibility) {
  if (visibility === 'Private') return 'Private';
  if (visibility === 'Shared') return 'Shared · friends can edit';
  return 'Friends can view';
}

function buildDemoSummary(habits) {
  const bestCurrentStreak = habits.reduce((max, h) => Math.max(max, h.currentStreak || 0), 0);
  const bestLongestStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak || 0), 0);
  const nextMilestone = defaultMilestones.find((b) => b.requiredStreak > bestCurrentStreak) || null;
  return {
    bestCurrentStreak,
    bestLongestStreak,
    activeStreakHabitsCount: habits.filter((h) => (h.currentStreak || 0) > 0).length,
    totalBadgesEarned: defaultMilestones.filter((b) => b.requiredStreak <= bestLongestStreak).length,
    nextMilestone,
    daysToNextMilestone: nextMilestone ? nextMilestone.requiredStreak - bestCurrentStreak : null,
    habits: habits.map((h) => ({
      habitId: h.id,
      habitTitle: h.title,
      goalId: h.goalId,
      currentStreak: h.currentStreak || 0,
      longestStreak: h.longestStreak || 0,
      lastCheckInDate: h.lastCheckInDate || null,
      checkedInToday: Boolean(h.checkedInToday),
      isStreakActive: (h.currentStreak || 0) > 0,
    })),
  };
}

function buildDemoBadges(habits) {
  const bestLongest = habits.reduce((max, h) => Math.max(max, h.longestStreak || 0), 0);
  return defaultMilestones.map((b) => ({
    ...b,
    isEarned: b.requiredStreak <= bestLongest,
    earnedCount: b.requiredStreak <= bestLongest ? 1 : 0,
    firstEarnedAt: b.requiredStreak <= bestLongest ? '2026-11-24T00:00:00Z' : null,
  }));
}

function buildHeatmapCells(recentLogs, habitType, targetCount) {
  const logsByDate = Object.fromEntries((recentLogs || []).map((l) => [l.logDate, l]));
  const todayUtc = new Date(`${todayIso()}T00:00:00Z`);
  // Align the 35-day grid so columns match Mon (0) .. Sun (6) and the current week is on the bottom row.
  const dowMondayZero = (todayUtc.getUTCDay() + 6) % 7;
  const endOfGrid = new Date(todayUtc);
  endOfGrid.setUTCDate(endOfGrid.getUTCDate() + (6 - dowMondayZero));
  const startOfGrid = new Date(endOfGrid);
  startOfGrid.setUTCDate(startOfGrid.getUTCDate() - 34);

  const maxAmount = Math.max(
    targetCount || 0,
    ...recentLogs.map((l) => Number(l.amount) || 0),
    1,
  );

  const cells = [];
  for (let i = 0; i < 35; i++) {
    const cellDate = new Date(startOfGrid);
    cellDate.setUTCDate(startOfGrid.getUTCDate() + i);
    const iso = cellDate.toISOString().slice(0, 10);
    const isFuture = cellDate > todayUtc;
    const log = logsByDate[iso];

    let intensity = 0;
    if (log) {
      if (habitType === 'Amount') {
        const ratio = Math.min(1, (Number(log.amount) || 0) / maxAmount);
        intensity = ratio >= 0.9 ? 4 : ratio >= 0.5 ? 3 : ratio >= 0.25 ? 2 : 1;
      } else {
        intensity = 4;
      }
    }

    cells.push({
      iso,
      isFuture,
      intensity,
      log,
    });
  }
  return cells;
}

function Icon({ name }) {
  const paths = {
    Today: <><circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
    Goals: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></>,
    Habits: <path d="m5 12 4 4L19 6"/>,
    Friends: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1m1-14a3 3 0 0 1 0 6m2 2a5 5 0 0 1 3 5v1"/></>,
    Badges: <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4m-3-1v5m-4 4h8m-7-4h6l2 4H8z"/></>,
    Profile: <><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
    Leaf: <><path d="M20 4c-9 0-15 3-15 10a6 6 0 0 0 6 6c7 0 10-7 9-16Z"/><path d="M5 20c2-5 6-8 12-11"/></>,
    Plus: <path d="M12 5v14m-7-7h14"/>,
    Arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.Profile}</svg>;
}

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.2 8.4 6.5 11.6 12.8 4.6" />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getUser() : null));
  const [demoMode, setDemoMode] = useState(() => localStorage.getItem('bloom-demo') === 'true');
  const [demoName, setDemoName] = useState(() => readLocal().demoName || 'Salma Khaled');
  const [page, setPage] = useState(() => (getToken() || localStorage.getItem('bloom-demo') === 'true' ? 'today' : 'login'));

  const [goals, setGoals] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? (readLocal().demoGoals || sampleGoals) : []));
  const [categories, setCategories] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? sampleCategories : []));
  const [habits, setHabits] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? (readLocal().demoHabits || sampleHabits) : []));
  const [streakSummary, setStreakSummary] = useState(null);
  const [badgeCatalog, setBadgeCatalog] = useState([]);
  const [myBadges, setMyBadges] = useState([]);

  const [friends, setFriends] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? (readLocal().demoFriends || sampleFriends) : []));
  const [sentRequests, setSentRequests] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? (readLocal().demoSentRequests || []) : []));
  const [friendRequests, setFriendRequests] = useState(() => (localStorage.getItem('bloom-demo') === 'true' ? (readLocal().demoFriendRequests || sampleIncomingRequests) : []));

  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [selectedHabitId, setSelectedHabitId] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);
  const [editingHabit, setEditingHabit] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [detailVersion, setDetailVersion] = useState(0);

  const persistLocal = useCallback((next) => {
    const current = readLocal();
    localStorage.setItem(KEY, JSON.stringify({ ...current, ...next }));
  }, []);

  const loadAppData = useCallback(async () => {
    if (!getToken()) return;
    setLoadingData(true);
    try {
      const [meData, goalsData, categoriesData, summaryData, catalogData, earnedData, friendsData, pendingData] = await Promise.all([
        api.me().catch(() => null),
        api.goals(),
        api.categories().catch(() => []),
        api.streaksSummary().catch(() => null),
        api.badges().catch(() => []),
        api.myBadges().catch(() => []),
        api.friends().catch(() => []),
        api.pendingFriendRequests().catch(() => ({ incoming: [], outgoing: [] })),
      ]);

      const habitGroups = await Promise.all(
        goalsData.map((g) => api.habitsByGoal(g.id).catch(() => [])),
      );

      const goalsById = Object.fromEntries(goalsData.map((g) => [g.id, g]));
      const categoriesById = Object.fromEntries(categoriesData.map((c) => [c.id, c]));
      const summaryByHabitId = Object.fromEntries((summaryData?.habits || []).map((s) => [s.habitId, s]));
      const todayDate = todayIso();
      const yesterdayIso = offsetIso(-1);

      const flatHabits = habitGroups.flat().map((h) => ({
        ...h,
        goalTitle: goalsById[h.goalId]?.title || 'Goal',
        categoryName: h.categoryId ? (categoriesById[h.categoryId]?.name || '') : '',
        checkedInToday: h.checkedInToday !== undefined
          ? Boolean(h.checkedInToday)
          : Boolean(summaryByHabitId[h.id]?.checkedInToday || h.lastCheckInDate === todayDate),
        checkedInYesterday: h.checkedInYesterday !== undefined
          ? Boolean(h.checkedInYesterday)
          : h.lastCheckInDate === yesterdayIso,
      }));

      if (meData) setUser(meData);
      setGoals(goalsData);
      setCategories(categoriesData);
      setHabits(flatHabits);
      setStreakSummary(summaryData);
      setBadgeCatalog(catalogData);
      setMyBadges(earnedData);
      setFriends((friendsData || []).map((f) => ({
        friendshipId: f.friendshipId,
        id: f.friend.id,
        name: f.friend.name,
        username: f.friend.username,
        since: f.since,
      })));
      setFriendRequests(pendingData?.incoming || []);
      setSentRequests(pendingData?.outgoing || []);
      setError('');
    } catch (e) {
      if (e.status !== 401) setError(`Could not load your data: ${e.message}`);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => onUnauthorized(() => {
    localStorage.removeItem('bloom-demo');
    setDemoMode(false);
    setUser(null);
    setGoals([]);
    setCategories([]);
    setHabits([]);
    setStreakSummary(null);
    setBadgeCatalog([]);
    setMyBadges([]);
    setFriends([]);
    setFriendRequests([]);
    setSentRequests([]);
    setPage('login');
    setNotice('');
    setError('Your session expired. Please sign in again.');
  }), []);

  useEffect(() => {
    if (getToken() && !demoMode) {
      loadAppData();
    }
  }, [demoMode, loadAppData]);

  useEffect(() => {
    if (demoMode) {
      persistLocal({
        demoName,
        demoGoals: goals,
        demoHabits: habits,
        demoFriends: friends,
        demoFriendRequests: friendRequests,
        demoSentRequests: sentRequests,
      });
    }
  }, [demoMode, demoName, goals, habits, friends, friendRequests, sentRequests, persistLocal]);

  const effectiveSummary = demoMode ? buildDemoSummary(habits) : (streakSummary || {
    bestCurrentStreak: habits.reduce((m, h) => Math.max(m, h.currentStreak || 0), 0),
    bestLongestStreak: habits.reduce((m, h) => Math.max(m, h.longestStreak || 0), 0),
    activeStreakHabitsCount: habits.filter((h) => (h.currentStreak || 0) > 0).length,
    totalBadgesEarned: myBadges.length,
    nextMilestone: defaultMilestones[0],
    daysToNextMilestone: defaultMilestones[0].requiredStreak,
    habits: [],
  });

  const effectiveBadges = demoMode
    ? buildDemoBadges(habits)
    : (badgeCatalog.length ? badgeCatalog : defaultMilestones.map((b) => ({ ...b, isEarned: false, earnedCount: 0, firstEarnedAt: null })));

  const displayName = demoMode ? demoName : (user?.name || 'Bloom User');
  const username = demoMode ? 'salma.k' : (user?.username || 'user');
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const activeHabits = habits.filter((h) => h.isActive !== false);
  const checkedTodayCount = activeHabits.filter((h) => h.checkedInToday).length;
  const today = new Date();

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || null;
  const selectedHabit = habits.find((h) => h.id === selectedHabitId) || null;

  function logout() {
    signOut();
    localStorage.removeItem('bloom-demo');
    setDemoMode(false);
    setUser(null);
    setGoals([]);
    setCategories([]);
    setHabits([]);
    setStreakSummary(null);
    setBadgeCatalog([]);
    setMyBadges([]);
    setFriends([]);
    setFriendRequests([]);
    setSentRequests([]);
    setSelectedFriend(null);
    setSelectedGoalId(null);
    setSelectedHabitId(null);
    setPage('login');
    setError('');
    setNotice('');
  }

  function enterDemo() {
    localStorage.setItem('bloom-demo', 'true');
    const previewGoals = readLocal().demoGoals || sampleGoals;
    const previewHabits = readLocal().demoHabits || sampleHabits;
    setDemoMode(true);
    setGoals(previewGoals);
    setCategories(sampleCategories);
    setHabits(previewHabits);
    setFriends(readLocal().demoFriends || sampleFriends);
    setFriendRequests(readLocal().demoFriendRequests || sampleIncomingRequests);
    setSentRequests(readLocal().demoSentRequests || []);
    setStreakSummary(null);
    setBadgeCatalog([]);
    setMyBadges([]);
    setError('');
    setNotice('');
    setPage('today');
  }

  async function authenticate(mode, values) {
    setError('');
    setNotice('');
    try {
      const nextUser = mode === 'register'
        ? await api.register(values)
        : await api.login(values.usernameOrEmail, values.password);
      localStorage.removeItem('bloom-demo');
      setDemoMode(false);
      setUser(nextUser);
      setPage('today');
      await loadAppData();
    } catch (e) {
      setError(e.message);
    }
  }

  async function createCategoryIfNeeded(name) {
    const trimmed = (name || '').trim();
    if (!trimmed) return null;
    const existing = categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing;
    if (demoMode) {
      const created = { id: `demo-cat-${crypto.randomUUID()}`, name: trimmed };
      setCategories((items) => [...items, created]);
      return created;
    }
    const created = await api.createCategory(trimmed);
    setCategories((items) => [...items, created]);
    return created;
  }

  async function saveGoal(values) {
    setError('');
    setNotice('');
    try {
      const goalValues = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        priority: values.priority,
        visibility: values.visibility,
      };
      if (demoMode) {
        if (editingGoal?.id) {
          const updated = { ...editingGoal, ...goalValues };
          setGoals((items) => items.map((g) => (g.id === updated.id ? updated : g)));
          setHabits((items) => items.map((h) => (h.goalId === updated.id ? { ...h, goalTitle: updated.title } : h)));
        } else {
          const created = { ...goalValues, id: `demo-${crypto.randomUUID()}`, createdAt: new Date().toISOString() };
          setGoals((items) => [created, ...items]);
        }
        setEditingGoal(null);
        setPage('goals');
        return;
      }

      if (editingGoal?.id) {
        await api.updateGoal(editingGoal.id, goalValues);
        setNotice(`Updated "${goalValues.title}".`);
      } else {
        await api.createGoal(goalValues);
        setNotice(`Created goal "${goalValues.title}".`);
      }
      setEditingGoal(null);
      setPage('goals');
      await loadAppData();
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function removeGoal(goal) {
    if (!goal?.id || !window.confirm(`Delete “${goal.title}” and all its habits?`)) return;
    setError('');
    setNotice('');
    try {
      if (demoMode) {
        setGoals((items) => items.filter((g) => g.id !== goal.id));
        setHabits((items) => items.filter((h) => h.goalId !== goal.id));
      } else {
        await api.deleteGoal(goal.id);
        await loadAppData();
      }
      setSelectedGoalId(null);
      setEditingGoal(null);
      setPage('goals');
      setNotice(`Deleted "${goal.title}".`);
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function updateGoalVisibility(goal, visibility) {
    if (!goal?.id) return;
    setError('');
    try {
      if (demoMode) {
        setGoals((items) => items.map((g) => (g.id === goal.id ? { ...g, visibility } : g)));
        return;
      }
      await api.updateGoal(goal.id, {
        title: goal.title,
        description: goal.description,
        priority: goal.priority,
        visibility,
      });
      await loadAppData();
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function saveHabit(values) {
    setError('');
    setNotice('');
    try {
      let categoryId = values.categoryId || null;
      if (values.newCategory?.trim()) {
        const createdCat = await createCategoryIfNeeded(values.newCategory);
        categoryId = createdCat?.id ?? null;
      }

      const isAmount = values.type === 'Amount';
      const parsedTarget = isAmount && values.targetCount !== '' && values.targetCount != null
        ? Number(values.targetCount)
        : null;

      if (demoMode) {
        const targetGoal = goals.find((g) => String(g.id) === String(values.goalId));
        const cat = categories.find((c) => String(c.id) === String(categoryId));
        if (editingHabit?.id) {
          const updated = {
            ...editingHabit,
            title: values.title.trim(),
            description: values.description?.trim() || null,
            goalId: targetGoal?.id ?? editingHabit.goalId,
            goalTitle: targetGoal?.title ?? editingHabit.goalTitle,
            categoryId: cat?.id ?? null,
            categoryName: cat?.name ?? '',
            priority: values.priority,
            type: values.type,
            unit: isAmount ? values.unit.trim() : null,
            targetCount: parsedTarget,
            startDate: values.startDate || todayIso(),
            isActive: values.isActive !== false,
          };
          setHabits((items) => items.map((h) => (h.id === updated.id ? updated : h)));
          setSelectedHabitId(updated.id);
          setEditingHabit(null);
          setPage('habit-detail');
        } else {
          const created = {
            id: `demo-h-${crypto.randomUUID()}`,
            title: values.title.trim(),
            description: values.description?.trim() || null,
            goalId: targetGoal?.id ?? goals[0]?.id,
            goalTitle: targetGoal?.title ?? goals[0]?.title ?? 'Goal',
            categoryId: cat?.id ?? null,
            categoryName: cat?.name ?? '',
            priority: values.priority,
            type: values.type,
            unit: isAmount ? values.unit.trim() : null,
            targetCount: parsedTarget,
            startDate: values.startDate || todayIso(),
            isActive: true,
            checkedInToday: false,
            todayAmount: null,
            todayNote: null,
            checkedInYesterday: false,
            yesterdayAmount: null,
            yesterdayNote: null,
            currentStreak: 0,
            longestStreak: 0,
            lastCheckInDate: null,
          };
          setHabits((items) => [...items, created]);
          setEditingHabit(null);
          setPage('habits');
        }
        return;
      }

      const basePayload = {
        title: values.title.trim(),
        description: values.description?.trim() || null,
        type: values.type,
        priority: values.priority,
        unit: isAmount ? values.unit.trim() : null,
        targetCount: parsedTarget,
        categoryId: categoryId ? Number(categoryId) : null,
        startDate: values.startDate || todayIso(),
      };

      if (editingHabit?.id) {
        await api.updateHabit(editingHabit.id, {
          ...basePayload,
          isActive: values.isActive !== false,
        });
        if (Number(values.goalId) !== editingHabit.goalId) {
          await api.moveHabitToGoal(editingHabit.id, Number(values.goalId));
        }
        setSelectedHabitId(editingHabit.id);
        setEditingHabit(null);
        setNotice(`Updated "${basePayload.title}".`);
        setDetailVersion((v) => v + 1);
        await loadAppData();
        setPage('habit-detail');
      } else {
        const created = await api.createHabit({
          ...basePayload,
          goalId: Number(values.goalId),
        });
        setEditingHabit(null);
        setSelectedHabitId(created.id);
        setNotice(`Created habit "${created.title}".`);
        await loadAppData();
        setPage('habits');
      }
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function deleteHabit(habit) {
    if (!habit?.id || !window.confirm(`Delete “${habit.title}”?`)) return;
    setError('');
    setNotice('');
    try {
      if (demoMode) {
        setHabits((items) => items.filter((h) => h.id !== habit.id));
      } else {
        await api.deleteHabit(habit.id);
        await loadAppData();
      }
      setEditingHabit(null);
      setSelectedHabitId(null);
      setPage('habits');
      setNotice(`Deleted "${habit.title}".`);
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function removeHabitFromGoal(goal, habit) {
    if (!goal?.id || !habit?.id) return;
    if (!window.confirm(`Remove “${habit.title}” from “${goal.title}”? Every habit belongs to a goal, so removing it will delete the habit.`)) return;
    setError('');
    setNotice('');
    try {
      if (demoMode) {
        setHabits((items) => items.filter((h) => h.id !== habit.id));
      } else {
        await api.removeHabitFromGoal(goal.id, habit.id);
        await loadAppData();
      }
      setNotice(`Removed "${habit.title}" from "${goal.title}".`);
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function checkInHabit(habit, day = 'Today', amount = null, note = null, isUpdate = false) {
    if (!habit?.id) return;
    setError('');
    setNotice('');

    if (habit.isActive === false) {
      setError(`"${habit.title}" is paused. Re-enable it in Edit habit to check in.`);
      return;
    }

    const hasExplicitAmount = amount !== null && amount !== undefined && String(amount).trim() !== '';
    if (habit.type === 'Amount') {
      if (hasExplicitAmount) {
        const numeric = Number(amount);
        if (!Number.isFinite(numeric) || numeric <= 0) {
          setError(`Enter a positive amount (${habit.unit || 'units'}) to log "${habit.title}".`);
          return;
        }
      } else if (!(habit.targetCount > 0)) {
        setError(`Enter an amount (${habit.unit || 'units'}) or set a daily target on "${habit.title}".`);
        return;
      }
    }

    if (demoMode) {
      const resolved = habit.type === 'Amount'
        ? (hasExplicitAmount ? Number(amount) : Number(habit.targetCount))
        : null;

      setHabits((items) => items.map((h) => {
        if (h.id !== habit.id) return h;
        const alreadyChecked = day === 'Yesterday' ? h.checkedInYesterday : h.checkedInToday;
        const nextStreak = alreadyChecked ? h.currentStreak : (h.currentStreak || 0) + 1;
        return {
          ...h,
          ...(day === 'Yesterday'
            ? { checkedInYesterday: true, yesterdayAmount: resolved, yesterdayNote: note ?? h.yesterdayNote }
            : { checkedInToday: true, todayAmount: resolved, todayNote: note ?? h.todayNote, lastCheckInDate: todayIso() }),
          currentStreak: nextStreak,
          longestStreak: Math.max(h.longestStreak || 0, nextStreak),
        };
      }));
      setNotice(`${isUpdate ? 'Updated' : 'Logged'} "${habit.title}" for ${day.toLowerCase()}.`);
      return;
    }

    try {
      const payload = {
        ...(habit.type === 'Amount' && hasExplicitAmount ? { amount: Number(amount) } : {}),
        ...(note !== null && note !== undefined ? { note: String(note).trim() } : {}),
      };

      let res;
      if (isUpdate) {
        res = day === 'Yesterday'
          ? await api.upsertCheckInYesterday(habit.id, payload)
          : await api.upsertCheckInToday(habit.id, payload);
      } else {
        res = day === 'Yesterday'
          ? await api.checkInYesterday(habit.id, payload)
          : await api.checkInToday(habit.id, payload);
      }

      // Immediately reflect the check-in in UI state before the background reload finishes
      setHabits((items) => items.map((h) => {
        if (h.id !== habit.id) return h;
        return {
          ...h,
          ...(day === 'Yesterday'
            ? { checkedInYesterday: true, yesterdayAmount: res.amount ?? h.yesterdayAmount, yesterdayNote: res.note ?? h.yesterdayNote }
            : { checkedInToday: true, todayAmount: res.amount ?? h.todayAmount, todayNote: res.note ?? h.todayNote, lastCheckInDate: res.logDate || todayIso() }),
          currentStreak: res.currentStreak ?? h.currentStreak,
          longestStreak: res.longestStreak ?? h.longestStreak,
        };
      }));

      if (res.newlyEarnedBadges?.length) {
        const names = res.newlyEarnedBadges.map((b) => b.badgeName).join(', ');
        setNotice(`Badge unlocked: ${names} on "${habit.title}"! (${res.currentStreak}-day streak)`);
      } else if (habit.type === 'Amount') {
        setNotice(`${isUpdate ? 'Updated' : 'Logged'} ${res.amount} ${habit.unit || ''} for "${habit.title}" (${day.toLowerCase()}) · ${res.currentStreak}-day streak.`);
      } else {
        setNotice(`${isUpdate ? 'Updated' : 'Checked in'} "${habit.title}" for ${day.toLowerCase()} · ${res.currentStreak}-day streak.`);
      }

      setDetailVersion((v) => v + 1);
      await loadAppData();
    } catch (e) {
      if (e.status === 409) {
        setHabits((items) => items.map((h) => (
          h.id === habit.id
            ? (day === 'Yesterday' ? { ...h, checkedInYesterday: true } : { ...h, checkedInToday: true })
            : h
        )));
      }
      if (e.status === 405) {
        setError('Backend needs a restart to apply the new check-in endpoints — stop and re-run bloom.api.');
      } else if (e.status !== 401) {
        setError(e.message);
      }
    }
  }

  async function undoCheckIn(habit, day = 'Today') {
    if (!habit?.id) return;
    setError('');
    setNotice('');

    if (demoMode) {
      setHabits((items) => items.map((h) => {
        if (h.id !== habit.id) return h;
        const nextStreak = Math.max(0, (h.currentStreak || 1) - 1);
        return {
          ...h,
          ...(day === 'Yesterday'
            ? { checkedInYesterday: false, yesterdayAmount: null, yesterdayNote: null }
            : { checkedInToday: false, todayAmount: null, todayNote: null }),
          currentStreak: nextStreak,
        };
      }));
      setNotice(`Undid ${day.toLowerCase()} check-in for "${habit.title}".`);
      return;
    }

    try {
      const res = day === 'Yesterday'
        ? await api.undoCheckInYesterday(habit.id)
        : await api.undoCheckInToday(habit.id);

      // Immediately uncheck in UI state before the background reload finishes
      setHabits((items) => items.map((h) => {
        if (h.id !== habit.id) return h;
        return {
          ...h,
          ...(day === 'Yesterday'
            ? { checkedInYesterday: false, yesterdayAmount: null, yesterdayNote: null }
            : { checkedInToday: false, todayAmount: null, todayNote: null }),
          currentStreak: res?.currentStreak ?? Math.max(0, (h.currentStreak || 1) - 1),
          longestStreak: res?.longestStreak ?? h.longestStreak,
          lastCheckInDate: res?.lastCheckInDate ?? h.lastCheckInDate,
        };
      }));

      setNotice(`Undid ${day.toLowerCase()} check-in for "${habit.title}" · ${res.currentStreak}-day streak.`);
      setDetailVersion((v) => v + 1);
      await loadAppData();
    } catch (e) {
      if (e.status === 405) {
        setError('Backend needs a restart to enable unchecking — stop and re-run bloom.api.');
      } else if (e.status !== 401) {
        setError(e.message);
      }
    }
  }

  async function updateProfileName(nextName) {
    const trimmed = (nextName || '').trim();
    if (!trimmed) {
      setError('Name cannot be empty.');
      return false;
    }
    setError('');
    setNotice('');
    if (demoMode) {
      setDemoName(trimmed);
      setNotice('Updated your display name (preview mode).');
      return true;
    }
    try {
      const updated = await api.updateMe(trimmed);
      setUser(updated);
      setNotice('Updated your display name.');
      return true;
    } catch (e) {
      if (e.status === 404 || e.status === 405) {
        setError('Backend needs a restart to apply /api/users/me — stop and re-run bloom.api.');
      } else if (e.status !== 401) {
        setError(e.message);
      }
      return false;
    }
  }

  async function deleteAccount() {
    const confirmed = window.confirm(
      'Delete your account permanently? This removes all your goals, habits, check-ins, streaks, badges, and friendships for good.',
    );
    if (!confirmed) return;

    setError('');
    setNotice('');
    if (demoMode) {
      logout();
      setNotice('Exited preview mode.');
      return;
    }
    try {
      await api.deleteMe();
      logout();
      setNotice('Your account has been permanently deleted.');
    } catch (e) {
      if (e.status === 405) {
        setError('Backend needs a restart to apply /api/users/me — stop and re-run bloom.api.');
      } else if (e.status !== 401) {
        setError(e.message);
      }
    }
  }

  async function sendFriendRequest(rawUsername) {
    const cleaned = (rawUsername || '').trim().replace(/^@+/, '');
    if (!cleaned) {
      setError('Enter a username to send a friend request.');
      return false;
    }
    setError('');
    setNotice('');
    if (demoMode) {
      const normalized = cleaned.toLowerCase();
      setSentRequests((items) => [
        ...items,
        { id: `demo-out-${crypto.randomUUID()}`, receiver: { id: crypto.randomUUID(), name: cleaned, username: normalized }, createdAt: new Date().toISOString() },
      ]);
      setNotice(`Sent friend request to @${normalized} (preview mode).`);
      return true;
    }
    try {
      const created = await api.sendFriendRequest(cleaned);
      setNotice(`Sent friend request to @${created.receiver.username}.`);
      await loadAppData();
      return true;
    } catch (e) {
      if (e.status !== 401) setError(e.message);
      return false;
    }
  }

  async function acceptFriendRequest(req) {
    setError('');
    setNotice('');
    if (demoMode) {
      setFriends((items) => [
        { friendshipId: req.id, id: req.requester.id, name: req.requester.name, username: req.requester.username, visibleGoals: 2, since: new Date().toISOString() },
        ...items,
      ]);
      setFriendRequests((items) => items.filter((r) => r.id !== req.id));
      setNotice(`You and ${req.requester.name} are now friends!`);
      return;
    }
    try {
      await api.acceptFriendRequest(req.id);
      setNotice(`You and ${req.requester.name} are now friends!`);
      await loadAppData();
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function declineFriendRequest(req) {
    setError('');
    setNotice('');
    if (demoMode) {
      setFriendRequests((items) => items.filter((r) => r.id !== req.id));
      setNotice(`Declined request from @${req.requester.username}.`);
      return;
    }
    try {
      await api.declineFriendRequest(req.id);
      setNotice(`Declined request from @${req.requester.username}.`);
      await loadAppData();
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  async function cancelOrRemoveFriendship(friendshipId, label) {
    setError('');
    setNotice('');
    if (demoMode) {
      setSentRequests((items) => items.filter((r) => r.id !== friendshipId));
      setFriends((items) => items.filter((f) => f.friendshipId !== friendshipId));
      setNotice(label);
      return;
    }
    try {
      await api.removeFriendship(friendshipId);
      setNotice(label);
      await loadAppData();
    } catch (e) {
      if (e.status !== 401) setError(e.message);
    }
  }

  if (!getToken() && !demoMode) {
    return (
      <AuthPage
        mode={page === 'register' ? 'register' : 'login'}
        onMode={(next) => { setError(''); setNotice(''); setPage(next); }}
        onSubmit={authenticate}
        onDemo={enterDemo}
        error={error}
        notice={notice}
      />
    );
  }

  const sidebarNextNote = effectiveSummary.nextMilestone
    ? `${effectiveSummary.daysToNextMilestone} more for the ${effectiveSummary.nextMilestone.name.toLowerCase()}`
    : 'All streak milestones reached!';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('today'); }}>
          <Icon name="Leaf" /><span>Bloom</span>
        </a>
        <nav className="nav-list" aria-label="Main navigation">
          {NAV.map(([key, label]) => (
            <button
              className={`nav-item ${page === key || (key === 'goals' && (page === 'goal-form' || page === 'goal-detail')) || (key === 'habits' && (page === 'habit-form' || page === 'habit-detail')) || (key === 'friends' && page === 'friend-profile') ? 'active' : ''}`}
              key={key}
              onClick={() => { setError(''); setNotice(''); setPage(key); }}
            >
              <Icon name={label} /><span>{label}</span>
              {key === 'friends' && friendRequests.length > 0 && (
                <span className="nav-badge">{friendRequests.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="streak-card">
            <span className="eyebrow">Best active streak</span>
            <strong>{effectiveSummary.bestCurrentStreak} <small>days</small></strong>
            <span className="muted small">{sidebarNextNote}</span>
          </div>
          <button className="user-mini" onClick={() => setPage('profile')}>
            <span className="avatar avatar-small">{initials}</span>
            <span><b>{displayName}</b><small>@{username}</small></span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <div className="mobile-top">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('today'); }}>
            <Icon name="Leaf" /><span>Bloom</span>
          </a>
          <button className="button button-quiet" onClick={logout}>Sign out</button>
        </div>

        {error && (
          <div className="alert" role="alert">
            <span>{error}</span>
            <button onClick={() => setError('')} aria-label="Dismiss">×</button>
          </div>
        )}
        {notice && (
          <div className="alert alert-success" role="status">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} aria-label="Dismiss">×</button>
          </div>
        )}

        {page === 'today' && (
          <TodayPage
            user={displayName}
            date={today}
            habits={activeHabits}
            goals={goals}
            summary={effectiveSummary}
            checkedCount={checkedTodayCount}
            loading={loadingData}
            onCheckIn={checkInHabit}
            onUndo={undoCheckIn}
            onAddHabit={() => {
              setEditingHabit(null);
              setPage(goals.length ? 'habit-form' : 'goal-form');
            }}
            onOpenGoal={(goal) => { setSelectedGoalId(goal.id); setPage('goal-detail'); }}
            onOpenHabit={(habit) => { setSelectedHabitId(habit.id); setPage('habit-detail'); }}
          />
        )}

        {page === 'goals' && (
          <GoalsPage
            goals={goals}
            habits={habits}
            loading={loadingData}
            categories={categories}
            onAdd={() => { setEditingGoal(null); setPage('goal-form'); }}
            onOpen={(goal) => { setSelectedGoalId(goal.id); setPage('goal-detail'); }}
          />
        )}

        {page === 'goal-form' && (
          <GoalForm
            goal={editingGoal}
            habits={editingGoal ? habits.filter((h) => h.goalId === editingGoal.id) : []}
            onSave={saveGoal}
            onCancel={() => setPage(editingGoal ? 'goal-detail' : 'goals')}
            onDelete={() => editingGoal && removeGoal(editingGoal)}
            onAddHabit={() => {
              if (editingGoal) {
                setEditingHabit({ goalId: editingGoal.id });
                setPage('habit-form');
              }
            }}
          />
        )}

        {page === 'goal-detail' && (
          <GoalDetail
            key={selectedGoal?.id || 'empty'}
            goal={selectedGoal}
            habits={habits.filter((h) => h.goalId === selectedGoal?.id)}
            onBack={() => setPage('goals')}
            onEdit={() => { setEditingGoal(selectedGoal); setPage('goal-form'); }}
            onDelete={() => selectedGoal && removeGoal(selectedGoal)}
            onAddHabit={() => { setEditingHabit({ goalId: selectedGoal?.id }); setPage('habit-form'); }}
            onOpenHabit={(habit) => { setSelectedHabitId(habit.id); setPage('habit-detail'); }}
            onRemoveHabit={(habit) => removeHabitFromGoal(selectedGoal, habit)}
            onVisibility={(visibility) => updateGoalVisibility(selectedGoal, visibility)}
          />
        )}

        {page === 'habits' && (
          <HabitsPage
            habits={habits}
            goalsCount={goals.length}
            summary={effectiveSummary}
            loading={loadingData}
            onCheckIn={(habit) => checkInHabit(habit, 'Today')}
            onUndo={(habit) => undoCheckIn(habit, 'Today')}
            onAdd={() => {
              setEditingHabit(null);
              setPage(goals.length ? 'habit-form' : 'goal-form');
            }}
            onOpen={(habit) => { setSelectedHabitId(habit.id); setPage('habit-detail'); }}
          />
        )}

        {page === 'habit-form' && (
          <HabitForm
            key={editingHabit?.id || `new-${editingHabit?.goalId || ''}`}
            habit={editingHabit?.id ? editingHabit : null}
            defaultGoalId={editingHabit?.goalId || goals[0]?.id || ''}
            goals={goals}
            categories={categories}
            onCreateGoal={() => { setEditingGoal(null); setPage('goal-form'); }}
            onCancel={() => setPage(editingHabit?.id ? 'habit-detail' : 'habits')}
            onDelete={() => editingHabit?.id && deleteHabit(editingHabit)}
            onSave={saveHabit}
          />
        )}

        {page === 'habit-detail' && (
          <HabitDetail
            key={selectedHabit?.id || 'none'}
            habit={selectedHabit}
            demoMode={demoMode}
            refreshKey={detailVersion}
            onBack={() => setPage('habits')}
            onEdit={() => { setEditingHabit(selectedHabit); setPage('habit-form'); }}
            onDelete={() => selectedHabit && deleteHabit(selectedHabit)}
            onCheckIn={(day, amount, note, isUpdate) => checkInHabit(selectedHabit, day, amount, note, isUpdate)}
            onUndo={(day) => undoCheckIn(selectedHabit, day)}
          />
        )}

        {page === 'friends' && (
          <FriendsPage
            friends={friends}
            requests={friendRequests}
            sentRequests={sentRequests}
            loading={loadingData}
            onSendRequest={sendFriendRequest}
            onAccept={acceptFriendRequest}
            onDecline={declineFriendRequest}
            onCancelSent={(req) => cancelOrRemoveFriendship(req.id, `Cancelled request to @${req.receiver.username}.`)}
            onRemoveFriend={(friend) => {
              if (window.confirm(`Remove @${friend.username} from your friends?`)) {
                cancelOrRemoveFriendship(friend.friendshipId, `Removed @${friend.username} from your friends.`);
              }
            }}
            onView={(friend) => { setSelectedFriend(friend); setPage('friend-profile'); }}
          />
        )}

        {page === 'friend-profile' && selectedFriend && (
          <FriendGoalsPage
            key={selectedFriend.id}
            friend={selectedFriend}
            demoMode={demoMode}
            categories={categories}
            onBack={() => setPage('friends')}
            onError={setError}
            onNotice={setNotice}
          />
        )}

        {page === 'badges' && (
          <BadgesPage
            summary={effectiveSummary}
            catalog={effectiveBadges}
            earnedBadges={myBadges}
            demoMode={demoMode}
            onOpenHabit={(habitId) => {
              if (habits.some((h) => h.id === habitId)) {
                setSelectedHabitId(habitId);
                setPage('habit-detail');
              }
            }}
          />
        )}

        {page === 'profile' && (
          <ProfilePage
            user={user}
            demoMode={demoMode}
            displayName={displayName}
            username={username}
            onSaveName={updateProfileName}
            onDeleteAccount={deleteAccount}
            onLogout={logout}
          />
        )}
      </main>

      <nav className="mobile-nav">
        {NAV.map(([key, label]) => (
          <button className={page === key ? 'active' : ''} key={key} onClick={() => { setError(''); setNotice(''); setPage(key); }}>
            <Icon name={label} /><span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function AuthPage({ mode, onMode, onSubmit, onDemo, error, notice }) {
  const [values, setValues] = useState({ name: '', username: '', email: '', password: '', usernameOrEmail: '' });
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    await onSubmit(mode, isRegister ? values : { usernameOrEmail: values.usernameOrEmail, password: values.password });
    setBusy(false);
  }
  return (
    <div className={`auth-screen ${isRegister ? 'register-screen' : ''}`}>
      <section className="auth-brand-panel">
        <a className="brand" href="#"><Icon name="Leaf" /><span>Bloom</span></a>
        {isRegister ? (
          <>
            <div className="auth-copy register-copy">
              <h1>Start your <em>first bloom.</em></h1>
              <ul>
                <li>Set goals and group habits inside them</li>
                <li>Check in daily, by completion or by amount</li>
                <li>Earn badges as your streaks grow</li>
              </ul>
            </div>
            <button className="register-signin" onClick={() => onMode('login')}>Already growing? <u>Sign in</u></button>
          </>
        ) : (
          <>
            <div className="auth-copy">
              <h1>Small habits, <em>blooming</em> day by day.</h1>
              <p>Plant a goal, tend its habits, and watch your streaks grow into badges. Share the season with friends.</p>
            </div>
            <div className="auth-dots"><i /><i /><i /><i /></div>
          </>
        )}
      </section>
      <section className="auth-form-panel">
        <form className="auth-form" onSubmit={submit}>
          <span className="eyebrow">{isRegister ? 'Create account' : 'Welcome back'}</span>
          <h2>{isRegister ? 'Join Bloom' : 'Sign in'}</h2>
          {error && <div className="alert" role="alert">{error}</div>}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}
          {isRegister && (
            <>
              <label>
                Name
                <input required autoComplete="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} placeholder="Your name" />
              </label>
              <label>
                Username
                <input required minLength="3" autoComplete="username" value={values.username} onChange={(e) => setValues({ ...values, username: e.target.value })} placeholder="Choose a username" />
                <small className="field-hint">Usernames are unique and friends add you by it.</small>
              </label>
              <label>
                Email
                <input required type="email" autoComplete="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} placeholder="you@example.com" />
              </label>
            </>
          )}
          {!isRegister && (
            <label>
              Username or email
              <input required autoComplete="username" value={values.usernameOrEmail} onChange={(e) => setValues({ ...values, usernameOrEmail: e.target.value })} placeholder="Your username or email" />
            </label>
          )}
          <label>
            Password
            <input required type="password" minLength={isRegister ? 8 : 1} autoComplete={isRegister ? 'new-password' : 'current-password'} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} placeholder={isRegister ? 'At least 8 characters' : '••••••••'} />
          </label>
          <button className="button button-primary full" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" onClick={() => onMode(isRegister ? 'login' : 'register')}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </button>
          </p>
          {!isRegister && (
            <button className="auth-preview" type="button" onClick={onDemo}>Explore a preview of the app</button>
          )}
        </form>
      </section>
    </div>
  );
}

function PageHead({ eyebrow, title, action, children }) {
  return (
    <header className="page-head">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{children}</div>
      {action}
    </header>
  );
}

function Stat({ label, value, suffix, note, progress }) {
  return (
    <div className="stat-card">
      <span className="eyebrow">{label}</span>
      <div className="stat-number">{value}{suffix ? <small>{suffix}</small> : null}</div>
      {progress != null && <div className="progress-track"><i style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div>}
      {note && <span className="muted small">{note}</span>}
    </div>
  );
}

function TodayPage({ user, date, habits, goals, summary, checkedCount, loading, onCheckIn, onUndo, onAddHabit, onOpenGoal, onOpenHabit }) {
  const [day, setDay] = useState('Today');
  const [draftAmounts, setDraftAmounts] = useState({});
  const [busyId, setBusyId] = useState(null);

  const dateText = day === 'Today' ? date : new Date(date.getTime() - 86400000);
  const groupedGoalIds = [...new Set(habits.map((h) => h.goalId))];
  const checkedYesterdayCount = habits.filter((h) => h.checkedInYesterday).length;
  const activeDayCount = day === 'Today' ? checkedCount : checkedYesterdayCount;

  const nextMilestone = summary.nextMilestone;
  const nextProgress = nextMilestone
    ? Math.round((summary.bestCurrentStreak / nextMilestone.requiredStreak) * 100)
    : 100;

  const draftKey = (habitId) => `${day}:${habitId}`;

  async function runBusy(habitId, fn) {
    setBusyId(habitId);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page-wrap">
      <PageHead
        eyebrow={dateText.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={<>{`Good ${date.getHours() < 12 ? 'morning' : date.getHours() < 18 ? 'afternoon' : 'evening'}, `}<em>{user.split(' ')[0]}</em></>}
        action={
          <div className="segmented">
            <button className={day === 'Today' ? 'selected' : ''} onClick={() => setDay('Today')}>Today</button>
            <button className={day === 'Yesterday' ? 'selected' : ''} onClick={() => setDay('Yesterday')}>Yesterday</button>
          </div>
        }
      />

      <section className="stats-grid">
        <Stat
          label={`Checked in ${day.toLowerCase()}`}
          value={activeDayCount}
          suffix={`of ${habits.length}`}
          note={habits.length ? `${Math.round((activeDayCount / habits.length) * 100)}% complete` : 'Add habits to start tracking'}
        />
        <Stat
          label="Best active streak"
          value={summary.bestCurrentStreak}
          suffix="days"
          note={summary.activeStreakHabitsCount ? `${summary.activeStreakHabitsCount} active streak${summary.activeStreakHabitsCount === 1 ? '' : 's'}` : 'One check-in keeps it alive'}
        />
        <Stat
          label="Next badge"
          value={nextMilestone ? nextMilestone.name : 'All earned'}
          progress={nextProgress}
          note={nextMilestone ? `${summary.daysToNextMilestone} day${summary.daysToNextMilestone === 1 ? '' : 's'} to go` : '1000-day milestone complete'}
        />
      </section>

      {loading && habits.length === 0 ? (
        <div className="loading">Gathering today’s habits…</div>
      ) : groupedGoalIds.length === 0 ? (
        <EmptyState
          title={goals.length ? 'Start with one small habit' : 'Plant your first goal'}
          body={goals.length
            ? 'A little care, repeated daily, turns into something wonderful.'
            : 'Every habit lives inside a goal. Create a goal first, then add habits to track daily.'}
          action={onAddHabit}
          actionText={goals.length ? 'Add your first habit' : 'Create a goal'}
        />
      ) : (
        groupedGoalIds.map((goalId) => {
          const entries = habits.filter((h) => h.goalId === goalId);
          const relatedGoal = goals.find((g) => g.id === goalId);
          const groupTitle = relatedGoal?.title || entries[0]?.goalTitle || 'Goal';
          const done = entries.filter((h) => (day === 'Today' ? h.checkedInToday : h.checkedInYesterday)).length;

          return (
            <section className="card habit-group" key={goalId}>
              <div className="group-head">
                <button className="text-title" onClick={() => relatedGoal && onOpenGoal(relatedGoal)}>{groupTitle}</button>
                <span className="muted small">{visibilitySubtext(relatedGoal?.visibility)}</span>
                <div className="group-progress">
                  <div className="progress-track"><i style={{ width: `${entries.length ? (done / entries.length) * 100 : 0}%` }} /></div>
                  <small>{done} of {entries.length}</small>
                </div>
              </div>

              {entries.map((habit) => {
                const checked = day === 'Today' ? habit.checkedInToday : habit.checkedInYesterday;
                const savedAmount = day === 'Today' ? habit.todayAmount : habit.yesterdayAmount;
                const key = draftKey(habit.id);
                const amountVal = draftAmounts[key] !== undefined
                  ? draftAmounts[key]
                  : (checked && savedAmount != null ? String(savedAmount) : (habit.targetCount ?? ''));
                const busy = busyId === habit.id;

                const handleCircleToggle = () => {
                  if (busy) return;
                  if (checked) {
                    runBusy(habit.id, async () => {
                      await onUndo(habit, day);
                      setDraftAmounts((prev) => {
                        const copy = { ...prev };
                        delete copy[key];
                        return copy;
                      });
                    });
                    return;
                  }
                  if (habit.type === 'Amount') {
                    const hasDraft = draftAmounts[key] !== undefined && String(draftAmounts[key]).trim() !== '';
                    if (hasDraft) {
                      runBusy(habit.id, () => onCheckIn(habit, day, draftAmounts[key]));
                    } else if (habit.targetCount > 0) {
                      // Send null amount so backend uses habit.TargetCount fallback
                      runBusy(habit.id, () => onCheckIn(habit, day, null));
                    } else {
                      onOpenHabit(habit);
                    }
                    return;
                  }
                  runBusy(habit.id, () => onCheckIn(habit, day));
                };

                const handleAmountLogOrUpdate = () => {
                  if (busy) return;
                  runBusy(habit.id, () => onCheckIn(habit, day, amountVal, null, checked));
                };

                return (
                  <div className="habit-row today-row" key={habit.id}>
                    <button
                      className={`check-circle ${checked ? 'checked' : ''}`}
                      disabled={busy}
                      onClick={handleCircleToggle}
                      title={checked ? `Undo ${day.toLowerCase()} check-in` : `Check in ${habit.title}`}
                      aria-label={checked ? `Undo ${habit.title}` : `Check in ${habit.title}`}
                    >
                      {checked ? <CheckMark /> : null}
                    </button>

                    <div className="today-habit-copy">
                      <button className="link-button" style={{ textAlign: 'left', padding: 0 }} onClick={() => onOpenHabit(habit)}>
                        <b>{habit.title}</b>
                      </button>
                      <div>
                        <span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'}</span>
                        {habit.categoryName && <small>{habit.categoryName} ·</small>}
                        <small>{habit.currentStreak || 0}-day streak</small>
                      </div>
                    </div>

                    {habit.type === 'Amount' ? (
                      <div className="today-amount">
                        <input
                          aria-label={`Amount for ${habit.title}`}
                          type="number"
                          min="0.01"
                          step="any"
                          disabled={busy}
                          value={amountVal}
                          placeholder={habit.targetCount ? String(habit.targetCount) : '0'}
                          onChange={(e) => setDraftAmounts({ ...draftAmounts, [key]: e.target.value })}
                        />
                        <span>{habit.unit}</span>
                        <button
                          className={`button ${checked ? 'button-soft' : 'button-primary'}`}
                          disabled={busy}
                          onClick={handleAmountLogOrUpdate}
                        >
                          {busy ? '…' : checked ? 'Update' : 'Log'}
                        </button>
                      </div>
                    ) : (
                      <button
                        className={`button ${checked ? 'button-soft' : 'button-primary'}`}
                        disabled={busy}
                        onClick={handleCircleToggle}
                      >
                        {busy ? '…' : checked ? `Done ${day.toLowerCase()}` : `Mark ${day.toLowerCase()}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          );
        })
      )}
    </div>
  );
}

function GoalsPage({ goals, habits, loading, categories, onAdd, onOpen }) {
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('date');

  const usedCategoryNames = [...new Set([
    ...categories.map((c) => c.name),
    ...habits.map((h) => h.categoryName).filter(Boolean),
  ])];

  const goalStatsMap = Object.fromEntries(
    goals.map((goal) => {
      const goalHabits = habits.filter((h) => h.goalId === goal.id);
      const active = goalHabits.filter((h) => h.isActive !== false);
      const doneToday = active.filter((h) => h.checkedInToday).length;
      const cats = [...new Set(goalHabits.map((h) => h.categoryName).filter(Boolean))];
      return [goal.id, { total: goalHabits.length, activeCount: active.length, doneToday, cats }];
    }),
  );

  const filtered = goals.filter((goal) => {
    if (category === 'All') return true;
    return (goalStatsMap[goal.id]?.cats || []).includes(category);
  });

  const sorted = [...filtered].sort((a, b) => (
    sortBy === 'priority'
      ? ({ High: 0, Medium: 1, Low: 2 }[a.priority] ?? 1) - ({ High: 0, Medium: 1, Low: 2 }[b.priority] ?? 1)
      : new Date(b.createdAt) - new Date(a.createdAt)
  ));

  return (
    <div className="page-wrap">
      <PageHead
        eyebrow="Your garden"
        title="Goals"
        action={<button className="button button-primary" onClick={onAdd}><Icon name="Plus" /> New goal</button>}
      />

      <div className="goals-toolbar">
        <div className="category-filters">
          {['All', ...usedCategoryNames].map((item) => (
            <button className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="sort-control">
          <span>Sort by</span>
          <div className="segmented">
            <button className={sortBy === 'date' ? 'selected' : ''} onClick={() => setSortBy('date')}>Date created</button>
            <button className={sortBy === 'priority' ? 'selected' : ''} onClick={() => setSortBy('priority')}>Priority</button>
          </div>
        </div>
      </div>

      {loading && goals.length === 0 ? (
        <div className="loading">Gathering your goals…</div>
      ) : sorted.length ? (
        <div className="goal-grid">
          {sorted.map((goal) => {
            const st = goalStatsMap[goal.id] || { total: 0, activeCount: 0, doneToday: 0, cats: [] };
            const pct = st.activeCount ? Math.round((st.doneToday / st.activeCount) * 100) : 0;
            return (
              <button className="card goal-card" key={goal.id} onClick={() => onOpen(goal)}>
                <div className="goal-card-top">
                  <span className="category-tag">{st.cats[0] || 'Goal'}</span>
                  <span className={`priority priority-${(goal.priority || 'medium').toLowerCase()}`}>{goal.priority || 'Medium'}</span>
                </div>
                <h2>{goal.title}</h2>
                <p>{goal.description || 'A goal is a small promise to your future self.'}</p>
                <div className="goal-progress-row">
                  <span>Today’s check-ins</span>
                  <b>{st.doneToday} of {st.activeCount}</b>
                </div>
                <div className="progress-track"><i style={{ width: `${pct}%` }} /></div>
                <div className="goal-card-bottom">
                  <span>{st.total} habit{st.total === 1 ? '' : 's'}</span>
                  <span>{visibilityLabel(goal.visibility)}</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Give your days a little direction"
          body={goals.length ? 'No goals have habits in this category yet.' : 'Choose something you’d like to grow, then build a few gentle habits around it.'}
          action={onAdd}
          actionText="Create a goal"
        />
      )}
    </div>
  );
}

function EmptyState({ title, body, action, actionText }) {
  return (
    <div className="empty-state">
      <span className="empty-flower"><Icon name="Leaf" /></span>
      <h2>{title}</h2>
      <p>{body}</p>
      <button className="button button-primary" onClick={action}><Icon name="Plus" />{actionText}</button>
    </div>
  );
}

function GoalForm({ goal, habits, onSave, onCancel, onDelete, onAddHabit }) {
  const [values, setValues] = useState({
    title: goal?.title || '',
    description: goal?.description || '',
    priority: goal?.priority || 'Medium',
    visibility: goal?.visibility || 'View',
  });
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    await onSave(values);
    setBusy(false);
  }

  return (
    <div className="page-wrap">
      <button className="back-link" onClick={onCancel}>‹ &nbsp;Back</button>
      <PageHead eyebrow={goal ? 'Edit goal' : 'New intention'} title={goal ? 'Shape your goal' : 'Plant a new goal'} />
      <form onSubmit={submit} className="editor-layout">
        <section className="card editor-card">
          <label>
            Goal name
            <input required maxLength="200" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} placeholder="What would you like to grow?" />
          </label>
          <label>
            Description
            <textarea rows="3" maxLength="1000" value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} placeholder="Why does this goal matter to you? (optional)" />
          </label>
          <label>
            Priority
            <div className="segmented priority-control">
              {['High', 'Medium', 'Low'].map((priority) => (
                <button type="button" className={values.priority === priority ? 'selected' : ''} onClick={() => setValues({ ...values, priority })} key={priority}>
                  {priority}
                </button>
              ))}
            </div>
          </label>
          <fieldset>
            <legend>Visibility (applies to all habits in this goal)</legend>
            {[
              ['View', 'View only', 'Friends can see the goal but cannot change it. This is the default.'],
              ['Private', 'Private', 'Only you can see it. Friends will not find it.'],
              ['Shared', 'Shared', 'Friends can see it and edit it, including its habits.'],
            ].map(([value, label, note]) => (
              <label className={`visibility-choice ${values.visibility === value ? 'chosen' : ''}`} key={value}>
                <input type="radio" name="visibility" value={value} checked={values.visibility === value} onChange={() => setValues({ ...values, visibility: value })} />
                <span><b>{label}</b><small>{note}</small></span>
              </label>
            ))}
          </fieldset>
          <div className="editor-actions">
            <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
            <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save goal'}</button>
          </div>
        </section>

        <aside className="goal-editor-side">
          <section className="card editor-aside">
            <h3>Habits in this goal</h3>
            {habits.length ? habits.map((habit) => (
              <div className="side-habit" key={habit.id}>
                <span className="side-check">{habit.checkedInToday ? '✓' : ''}</span>
                {habit.title}
              </div>
            )) : <p className="muted">No habits yet.</p>}
            <button type="button" className="button button-dashed" onClick={onAddHabit} disabled={!goal}>＋ &nbsp;New habit</button>
            {!goal && <small className="field-hint">Save the goal before adding habits.</small>}
          </section>
          {goal && <button type="button" className="button button-danger-outline full" onClick={onDelete}>Delete goal</button>}
        </aside>
      </form>
    </div>
  );
}

function GoalDetail({ goal, habits, onBack, onEdit, onDelete, onAddHabit, onOpenHabit, onRemoveHabit, onVisibility }) {
  const [visibility, setVisibility] = useState(goal?.visibility || 'View');

  if (!goal) {
    return (
      <div className="page-wrap">
        <button className="back-link" onClick={onBack}>‹ &nbsp;All goals</button>
        <EmptyState title="Choose a goal" body="Select a goal from your list to see its details." action={onBack} actionText="Back to goals" />
      </div>
    );
  }

  const active = habits.filter((h) => h.isActive !== false);
  const complete = active.filter((h) => h.checkedInToday).length;

  return (
    <div className="page-wrap">
      <button className="back-link" onClick={onBack}>‹ &nbsp;All goals</button>
      <div className="detail-heading">
        <div>
          <div className="detail-tags">
            <span className={`priority priority-${(goal.priority || 'medium').toLowerCase()}`}>{goal.priority || 'Medium'} priority</span>
            <span className="category-tag">{visibilityLabel(goal.visibility)}</span>
          </div>
          <h1>{goal.title}</h1>
          {goal.description && <p className="muted">{goal.description}</p>}
        </div>
        <div className="detail-actions">
          <button className="button button-outline" onClick={onEdit}>Edit goal</button>
          <button className="button button-primary" onClick={onAddHabit}>Add habit</button>
        </div>
      </div>

      <div className="goal-detail-grid">
        <div>
          <section className="goal-progress-banner">
            <span className="eyebrow">Today’s progress</span>
            <div className="goal-progress-banner-row">
              <strong>{complete} <small>of {active.length} active habits checked in</small></strong>
              <div className="progress-track"><i style={{ width: `${active.length ? (complete / active.length) * 100 : 0}%` }} /></div>
            </div>
          </section>

          <section className="card goal-habit-list">
            {habits.length ? habits.map((habit) => (
              <div className="goal-habit-item" key={habit.id}>
                <div>
                  <button className="link-button" style={{ textAlign: 'left', padding: 0 }} onClick={() => onOpenHabit(habit)}>
                    <b>{habit.title}</b>
                  </button>
                  <div className="habit-subline">
                    <span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'}</span>
                    <small>{habit.type === 'Amount' ? `By amount · ${habit.unit}${habit.targetCount ? ` (target ${habit.targetCount})` : ''}` : 'Completed'}</small>
                    {habit.categoryName && <small>· {habit.categoryName}</small>}
                    {habit.isActive === false && <span className="status-pill paused">Paused</span>}
                  </div>
                  <small>{habit.currentStreak || 0}-day streak · Best {habit.longestStreak || 0}</small>
                </div>
                <div className="goal-habit-actions">
                  <strong>
                    {habit.checkedInToday
                      ? (habit.type === 'Amount' && habit.todayAmount != null ? `${habit.todayAmount} ${habit.unit} today` : 'Done today')
                      : 'Not yet'}
                  </strong>
                  <button className="button button-outline" onClick={() => onRemoveHabit(habit)}>− &nbsp;Remove</button>
                </div>
              </div>
            )) : (
              <p className="muted">Add the habits that will help you grow this goal.</p>
            )}
            <div className="goal-habit-footer">
              <p>Every habit belongs to a goal. You can also move a habit to another goal from its edit screen.</p>
              <button className="button button-dashed" onClick={onAddHabit}>＋ &nbsp;Add habit to goal</button>
            </div>
          </section>
        </div>

        <aside className="card visibility-card">
          <h2>Who can see this</h2>
          <p className="muted">Visibility applies to every habit in this goal.</p>
          {[
            ['View', 'View only', 'Friends can see this goal but cannot change it. This is the default.'],
            ['Private', 'Private', 'Only you can see it. Friends will not find it.'],
            ['Shared', 'Shared', 'Friends can see it and edit it, including its habits.'],
          ].map(([value, label, note]) => (
            <label className={`visibility-choice ${visibility === value ? 'chosen dark-choice' : ''}`} key={value}>
              <input
                type="radio"
                name="goal-visibility"
                checked={visibility === value}
                onChange={() => { setVisibility(value); onVisibility(value); }}
              />
              <span><b>{label}</b><small>{note}</small></span>
            </label>
          ))}
        </aside>
      </div>

      <div className="detail-bottom">
        <button className="button button-danger-outline" onClick={onDelete}>Delete goal</button>
      </div>
    </div>
  );
}

function HabitsPage({ habits, goalsCount, summary, loading, onCheckIn, onUndo, onAdd, onOpen }) {
  const [busyId, setBusyId] = useState(null);
  const active = habits.filter((h) => h.isActive !== false);
  const doneToday = active.filter((h) => h.checkedInToday).length;

  async function toggleHabit(habit) {
    if (habit.isActive === false || busyId === habit.id) return;
    if (habit.checkedInToday) {
      setBusyId(habit.id);
      try { await onUndo(habit); } finally { setBusyId(null); }
      return;
    }
    if (habit.type === 'Amount' && !(habit.targetCount > 0)) {
      onOpen(habit);
      return;
    }
    setBusyId(habit.id);
    try { await onCheckIn(habit); } finally { setBusyId(null); }
  }

  return (
    <div className="page-wrap">
      <PageHead
        eyebrow="Show up, in small ways"
        title="Your habits"
        action={<button className="button button-primary" onClick={onAdd}><Icon name="Plus" /> New habit</button>}
      />

      <div className="habits-overview">
        <Stat label="Today's check-ins" value={doneToday} suffix={`of ${active.length}`} />
        <Stat label="Your rhythm" value={summary.bestCurrentStreak} suffix="days" note={`Best ever: ${summary.bestLongestStreak} days`} />
      </div>

      {loading && habits.length === 0 ? (
        <div className="loading">Gathering your habits…</div>
      ) : habits.length === 0 ? (
        <EmptyState
          title="No habits yet"
          body={goalsCount ? 'Create your first habit and start building a streak.' : 'Create a goal first, then attach habits to it.'}
          action={onAdd}
          actionText={goalsCount ? 'New habit' : 'Create a goal'}
        />
      ) : (
        <section className="card habits-list-card">
          {habits.map((habit) => {
            const disabled = habit.isActive === false || busyId === habit.id;
            const quickTitle = habit.checkedInToday
              ? 'Undo today check-in'
              : habit.type === 'Amount'
                ? (habit.targetCount > 0 ? `Quick log ${habit.targetCount} ${habit.unit}` : 'Open habit to log an amount')
                : `Check in ${habit.title}`;

            return (
              <div className="habit-row" key={habit.id}>
                <button
                  className={`check-circle ${habit.checkedInToday ? 'checked' : ''}`}
                  disabled={disabled}
                  onClick={() => toggleHabit(habit)}
                  title={quickTitle}
                  aria-label={quickTitle}
                >
                  {habit.checkedInToday ? <CheckMark /> : null}
                </button>
                <button className="habit-row-title link-button" onClick={() => onOpen(habit)}>
                  {habit.title}
                </button>
                <span className="habit-detail muted">
                  {habit.goalTitle}
                  {habit.categoryName ? ` · ${habit.categoryName}` : ''}
                  {habit.type === 'Amount' ? ` · ${habit.targetCount ? `${habit.targetCount} ` : ''}${habit.unit}` : ''}
                  {` · ${habit.currentStreak || 0}d streak`}
                </span>
                {habit.isActive === false ? (
                  <span className="status-pill paused">Paused</span>
                ) : (
                  <span className={`status-pill ${habit.checkedInToday ? 'done' : ''}`}>
                    {habit.checkedInToday
                      ? (habit.type === 'Amount' && habit.todayAmount != null ? `${habit.todayAmount} ${habit.unit}` : 'Done today')
                      : 'Not yet'}
                  </span>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

function HabitForm({ habit, defaultGoalId, goals, categories, onCreateGoal, onCancel, onDelete, onSave }) {
  const [values, setValues] = useState({
    title: habit?.title || '',
    description: habit?.description || '',
    goalId: habit?.goalId ?? defaultGoalId ?? goals[0]?.id ?? '',
    categoryId: habit?.categoryId ?? '',
    newCategory: '',
    priority: habit?.priority || 'Medium',
    type: habit?.type || 'Completed',
    unit: habit?.unit || '',
    targetCount: habit?.targetCount ?? '',
    startDate: habit?.startDate || todayIso(),
    isActive: habit ? habit.isActive !== false : true,
  });
  const [addingCat, setAddingCat] = useState(false);
  const [busy, setBusy] = useState(false);

  const selectedGoalTitle = goals.find((g) => String(g.id) === String(values.goalId))?.title || 'Choose a goal';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    await onSave(values);
    setBusy(false);
  }

  return (
    <div className="page-wrap">
      <button className="back-link" onClick={onCancel}>‹ &nbsp;Back</button>
      <PageHead eyebrow={habit ? 'Edit habit' : 'New habit'} title={habit ? <>Shape your <em>habit</em></> : <>Plant a <em>habit</em></>} />
      <form className="habit-editor-layout" onSubmit={submit}>
        <section className="card habit-editor">
          <label>
            Habit name
            <input required maxLength="200" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} placeholder="e.g. Read 30 pages" />
          </label>

          <label>
            Description
            <textarea rows="2" maxLength="1000" value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} placeholder="Optional notes or details" />
          </label>

          <label>
            Goal <span className="required-hint">(required)</span>
            <select required value={values.goalId} onChange={(e) => setValues({ ...values, goalId: e.target.value })}>
              <option value="">Choose a goal</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>{goal.title}</option>
              ))}
            </select>
            <small>Every habit lives inside one goal and follows that goal’s visibility.</small>
            {goals.length === 0 && (
              <button type="button" className="inline-link" onClick={onCreateGoal}>Create a goal first</button>
            )}
          </label>

          <label>
            Category <small>(optional)</small>
            {addingCat ? (
              <div className="inline-category-row">
                <input
                  maxLength="100"
                  value={values.newCategory}
                  onChange={(e) => setValues({ ...values, newCategory: e.target.value, categoryId: '' })}
                  placeholder="New category name (e.g. Health)"
                />
                <button type="button" className="button button-outline" onClick={() => { setAddingCat(false); setValues({ ...values, newCategory: '' }); }}>
                  Choose existing
                </button>
              </div>
            ) : (
              <div className="inline-category-row">
                <select value={values.categoryId} onChange={(e) => setValues({ ...values, categoryId: e.target.value })}>
                  <option value="">No category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <button type="button" className="button button-outline" onClick={() => setAddingCat(true)}>
                  + New
                </button>
              </div>
            )}
          </label>

          <div className="form-columns">
            <label>
              Priority
              <div className="segmented priority-control">
                {['High', 'Medium', 'Low'].map((priority) => (
                  <button type="button" className={values.priority === priority ? 'selected' : ''} onClick={() => setValues({ ...values, priority })} key={priority}>
                    {priority}
                  </button>
                ))}
              </div>
            </label>
            <label>
              Start date
              <input type="date" required value={values.startDate} onChange={(e) => setValues({ ...values, startDate: e.target.value })} />
              <small>Defaults to today; yesterday check-ins still work.</small>
            </label>
          </div>

          <fieldset>
            <legend>How do you check in?</legend>
            <div className="mode-options">
              {[
                ['Completed', 'A simple done for the day. We count days completed.'],
                ['Amount', 'Log any number each day. We show your daily average.'],
              ].map(([type, note]) => (
                <label className={`visibility-choice ${values.type === type ? 'chosen' : ''}`} key={type}>
                  <input type="radio" name="habit-type" checked={values.type === type} onChange={() => setValues({ ...values, type })} />
                  <span><b>{type === 'Amount' ? 'By amount' : type}</b><small>{note}</small></span>
                </label>
              ))}
            </div>
          </fieldset>

          {values.type === 'Amount' && (
            <div className="form-columns">
              <label>
                Unit <span className="required-hint">(required)</span>
                <input required maxLength="50" value={values.unit} onChange={(e) => setValues({ ...values, unit: e.target.value })} placeholder="pages, minutes, glasses" />
              </label>
              <label>
                Daily target <small>(used for 1-click check-ins)</small>
                <input type="number" min="1" step="1" value={values.targetCount} onChange={(e) => setValues({ ...values, targetCount: e.target.value })} placeholder="e.g. 30" />
              </label>
            </div>
          )}

          {habit && (
            <label className="inline-check">
              <input type="checkbox" checked={values.isActive} onChange={(e) => setValues({ ...values, isActive: e.target.checked })} />
              <span>Habit is active (uncheck to pause check-ins)</span>
            </label>
          )}

          <div className="editor-actions">
            <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>
            <button className="button button-primary" disabled={busy || goals.length === 0}>
              {busy ? 'Saving…' : 'Save habit'}
            </button>
          </div>
        </section>

        <aside className="habit-editor-preview">
          <section className="habit-preview">
            <span className="eyebrow">Preview</span>
            <h2>{values.title || 'Your new habit'}</h2>
            <p>
              {selectedGoalTitle} · {values.priority} ·{' '}
              {values.type === 'Amount'
                ? `log in ${values.unit || 'units'}${values.targetCount ? ` (target ${values.targetCount})` : ''}`
                : 'completed'}
            </p>
            <div className="preview-quick">
              <span />
              {values.type === 'Amount' ? <button type="button">Log</button> : null}
            </div>
          </section>
          <button className="button button-primary full" disabled={busy || goals.length === 0}>
            {busy ? 'Saving…' : 'Save habit'}
          </button>
          {habit && (
            <button type="button" className="button button-danger-outline full" onClick={onDelete}>
              Delete habit
            </button>
          )}
        </aside>
      </form>
    </div>
  );
}

function HabitDetail({ habit, demoMode, refreshKey, onBack, onEdit, onDelete, onCheckIn, onUndo }) {
  const [day, setDay] = useState('Today');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState(null);
  const [streak, setStreak] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const checkedForDay = day === 'Today' ? Boolean(habit?.checkedInToday) : Boolean(habit?.checkedInYesterday);
  const savedAmountForDay = day === 'Today' ? habit?.todayAmount : habit?.yesterdayAmount;
  const savedNoteForDay = day === 'Today' ? habit?.todayNote : habit?.yesterdayNote;

  useEffect(() => {
    if (!habit) return;
    if (checkedForDay && savedAmountForDay != null) {
      setAmount(String(savedAmountForDay));
    } else {
      setAmount(habit.targetCount != null ? String(habit.targetCount) : '');
    }
    setNote(savedNoteForDay || '');
  }, [habit?.id, day, checkedForDay, savedAmountForDay, savedNoteForDay, habit?.targetCount]);

  useEffect(() => {
    if (!habit?.id || demoMode) return;
    let active = true;
    setLoadingDetail(true);
    Promise.all([
      api.habitStats(habit.id).catch(() => null),
      api.habitStreak(habit.id).catch(() => null),
      api.habitCheckIns(habit.id, 35).catch(() => []),
    ]).then(([statsData, streakData, logsData]) => {
      if (!active) return;
      setStats(statsData);
      setStreak(streakData);
      setRecentLogs(logsData || []);
      setLoadingDetail(false);
    });
    return () => { active = false; };
  }, [habit?.id, demoMode, refreshKey]);

  if (!habit) {
    return (
      <div className="page-wrap">
        <button className="back-link" onClick={onBack}>‹ &nbsp;Habits</button>
        <EmptyState title="Habit not found" body="Pick a habit from your list to inspect its streak and check-in stats." action={onBack} actionText="Back to habits" />
      </div>
    );
  }

  const currentStreak = streak?.currentStreak ?? habit.currentStreak ?? 0;
  const longestStreak = streak?.longestStreak ?? habit.longestStreak ?? 0;
  const lastCheckInDate = streak?.lastCheckInDate ?? habit.lastCheckInDate;
  const checkedInToday = streak?.checkedInToday ?? habit.checkedInToday ?? false;
  const nextMilestone = streak?.nextMilestone ?? defaultMilestones.find((b) => b.requiredStreak > currentStreak) ?? null;
  const daysToNext = streak?.daysToNextMilestone ?? (nextMilestone ? nextMilestone.requiredStreak - currentStreak : null);
  const earnedBadges = streak?.earnedBadges || [];

  const demoLogs = [
    ...(habit.checkedInToday ? [{ logDate: todayIso(), completed: habit.type === 'Completed', amount: habit.todayAmount }] : []),
    ...(habit.checkedInYesterday ? [{ logDate: offsetIso(-1), completed: habit.type === 'Completed', amount: habit.yesterdayAmount }] : []),
  ];
  const heatmapCells = buildHeatmapCells(demoMode ? demoLogs : recentLogs, habit.type, habit.targetCount);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await onCheckIn(day, habit.type === 'Amount' ? amount : null, note, checkedForDay);
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    setBusy(true);
    try {
      await onUndo(day);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-wrap">
      <button className="back-link" onClick={onBack}>‹ &nbsp;{habit.goalTitle || 'Habits'}</button>
      <div className="habit-detail-heading">
        <div>
          <div className="detail-tags">
            <span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'} priority</span>
            <span className="category-tag">
              {habit.type === 'Amount'
                ? `By amount · ${habit.unit}${habit.targetCount ? ` (target ${habit.targetCount})` : ''}`
                : 'Completed'}
            </span>
            {habit.categoryName && <span className="category-tag">{habit.categoryName}</span>}
            {habit.isActive === false && <span className="status-pill paused">Paused</span>}
          </div>
          <h1>{habit.title}</h1>
          {habit.description && <p className="muted">{habit.description}</p>}
        </div>
        <div className="habit-detail-actions">
          <button className="button button-outline" onClick={onEdit}>Edit habit</button>
          <button className="button button-danger-outline" onClick={onDelete}>Delete</button>
        </div>
      </div>

      <section className="habit-stats">
        <Stat
          label="Current streak"
          value={currentStreak}
          suffix="days"
          note={checkedInToday ? 'Checked in today' : (currentStreak > 0 ? 'Check in today to keep it alive' : 'One check-in a day starts it')}
        />
        {habit.type === 'Amount' ? (
          <Stat
            label="Average per day"
            value={loadingDetail && !stats ? '…' : (stats?.averageDailyAmount ?? (demoMode ? (habit.todayAmount || 0) : 0))}
            suffix={`${habit.unit} / day`}
            note={stats ? `Total: ${stats.totalAmount ?? 0} ${habit.unit} across ${stats.totalCheckIns} check-in${stats.totalCheckIns === 1 ? '' : 's'}` : 'Log check-ins to build your average'}
          />
        ) : (
          <Stat
            label="Days completed"
            value={loadingDetail && !stats ? '…' : (stats?.daysCompleted ?? (demoMode ? currentStreak : 0))}
            suffix="days"
            note={stats ? `${stats.totalCheckIns} total check-in${stats.totalCheckIns === 1 ? '' : 's'}` : 'Completed check-ins'}
          />
        )}
        <Stat
          label="Best streak"
          value={longestStreak}
          suffix="days"
          note={lastCheckInDate ? `Last check-in: ${formatShortDate(lastCheckInDate)}` : `Starts ${formatShortDate(habit.startDate)}`}
        />
      </section>

      <div className="habit-history-layout">
        <form className="card checkin-card" onSubmit={handleSubmit}>
          <h2>Check in</h2>
          <div className="segmented day-toggle">
            <button type="button" className={day === 'Today' ? 'selected' : ''} onClick={() => setDay('Today')}>
              Today {habit.checkedInToday ? '✓' : ''}
            </button>
            <button type="button" className={day === 'Yesterday' ? 'selected' : ''} onClick={() => setDay('Yesterday')}>
              Yesterday {habit.checkedInYesterday ? '✓' : ''}
            </button>
          </div>

          {habit.type === 'Amount' ? (
            <label>
              How much did you do?
              <div className="amount-input-row">
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  required={!habit.targetCount}
                  disabled={busy || habit.isActive === false}
                  value={amount}
                  placeholder={habit.targetCount ? String(habit.targetCount) : '0'}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <span>{habit.unit}</span>
              </div>
            </label>
          ) : (
            <p className="muted">
              {checkedForDay
                ? `Checked in for ${day.toLowerCase()}. You can update your note or undo below.`
                : `Mark this habit complete for ${day.toLowerCase()}.`}
            </p>
          )}

          <label>
            Note <small>(optional)</small>
            <input
              className="note-input"
              maxLength="500"
              disabled={busy || habit.isActive === false}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="How did it go?"
            />
          </label>

          <div className="checkin-actions-stack">
            <button
              className="button button-primary full"
              disabled={busy || habit.isActive === false}
            >
              {busy
                ? 'Saving…'
                : habit.isActive === false
                  ? 'Habit is paused'
                  : checkedForDay
                    ? `Update ${day.toLowerCase()} check-in`
                    : habit.type === 'Amount'
                      ? `Log ${habit.unit || 'amount'} for ${day.toLowerCase()}`
                      : `Mark ${day.toLowerCase()} complete`}
            </button>

            {checkedForDay && (
              <button
                type="button"
                className="button button-outline full"
                disabled={busy}
                onClick={handleUndo}
              >
                Undo {day.toLowerCase()} check-in
              </button>
            )}
          </div>

          <small className="field-hint">
            Missed yesterday? Switch to Yesterday to backfill — your streak and badges recalculate automatically.
          </small>
        </form>

        <div className="detail-right-stack">
          <section className="card heatmap-card">
            <div className="heatmap-head">
              <h2>Last 5 weeks</h2>
              <small>{habit.type === 'Amount' ? 'Darker means closer to target' : 'Filled means completed'}</small>
            </div>
            <div className="heatmap-days">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => <span key={name}>{name}</span>)}
            </div>
            <div className="heatmap-grid">
              {heatmapCells.map((cell) => (
                <i
                  className={cell.intensity ? `heat-${cell.intensity}` : ''}
                  style={cell.isFuture ? { opacity: 0.35 } : undefined}
                  key={cell.iso}
                  title={
                    cell.log
                      ? `${formatShortDate(cell.iso)}: ${habit.type === 'Amount' ? `${cell.log.amount} ${habit.unit}` : 'Completed'}${cell.log.note ? ` — "${cell.log.note}"` : ''}`
                      : `${formatShortDate(cell.iso)}: No check-in`
                  }
                />
              ))}
            </div>
          </section>

          <section className="card milestone-panel">
            <div className="heatmap-head">
              <h2>Milestones & badges</h2>
              <small>{earnedBadges.length} earned on this habit</small>
            </div>

            <div className="milestone-progress-box">
              <span className="eyebrow">Next milestone</span>
              {nextMilestone ? (
                <>
                  <div className="milestone-progress-row">
                    <b>{nextMilestone.name}</b>
                    <span>{daysToNext} day{daysToNext === 1 ? '' : 's'} to go</span>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${Math.min(100, (currentStreak / nextMilestone.requiredStreak) * 100)}%` }} />
                  </div>
                </>
              ) : (
                <div className="milestone-progress-row">
                  <b>All 8 milestones unlocked!</b>
                  <span>1000+ days</span>
                </div>
              )}
            </div>

            <div className="earned-badges-list">
              {earnedBadges.length ? earnedBadges.map((ub) => (
                <div className="earned-badge-row" key={ub.id}>
                  <span className="badge-medal">{ub.requiredStreak}</span>
                  <div>
                    <b>{ub.badgeName}</b>
                    <small>{ub.badgeDescription} · Earned {formatShortDate(ub.earnedAt)}</small>
                  </div>
                </div>
              )) : (
                <p className="muted small">
                  {loadingDetail
                    ? 'Loading badges…'
                    : 'Keep checking in consecutively to earn your first 3-Day Streak badge on this habit.'}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function FriendsPage({ friends, requests, sentRequests, loading, onSendRequest, onAccept, onDecline, onCancelSent, onRemoveFriend, onView }) {
  const [usernameInput, setUsernameInput] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const ok = await onSendRequest(usernameInput);
      if (ok) setUsernameInput('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-wrap">
      <PageHead eyebrow="Your circle" title="Friends" />
      <form className="friend-request-form" onSubmit={submit}>
        <label htmlFor="friend-name">Add a friend by username</label>
        <div>
          <input
            id="friend-name"
            maxLength="51"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            placeholder="@username"
            required
          />
          <button className="button button-pink" disabled={busy}>
            {busy ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </form>

      <div className="friend-columns">
        <section className="card friends-list-card">
          <h2>Requests <small>· {requests.length}</small></h2>
          {requests.length ? requests.map((req) => {
            const requester = req.requester || { name: req.name || 'User', username: req.handle || 'user' };
            const initials = requester.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div className="friend-line" key={req.id || requester.username}>
                <span className="avatar">{initials}</span>
                <div className="friend-name">
                  <b>{requester.name}</b>
                  <small>@{requester.username}</small>
                </div>
                <div className="friend-row-actions">
                  <button className="button button-primary" onClick={() => onAccept(req)}>Accept</button>
                  <button className="button button-outline" onClick={() => onDecline(req)}>Decline</button>
                </div>
              </div>
            );
          }) : (
            <p className="muted small">{loading ? 'Checking requests…' : 'No incoming friend requests.'}</p>
          )}

          <div className="sent-request">
            <b>Sent requests ({sentRequests.length}):</b>
            {sentRequests.length ? (
              <div className="sent-chip-list">
                {sentRequests.map((req) => {
                  const receiver = req.receiver || { username: req.handle || 'user' };
                  return (
                    <span className="sent-chip" key={req.id || receiver.username}>
                      @{receiver.username}
                      <button
                        type="button"
                        onClick={() => onCancelSent(req)}
                        title={`Cancel request to @${receiver.username}`}
                        aria-label={`Cancel request to @${receiver.username}`}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : (
              <span> none pending</span>
            )}
          </div>
        </section>

        <section className="card friends-list-card">
          <h2>Friends <small>· {friends.length}</small></h2>
          {friends.length ? friends.map((friend) => {
            const uname = friend.username || friend.handle || 'user';
            const initials = friend.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div className="friend-line" key={friend.friendshipId || uname}>
                <span className="avatar">{initials}</span>
                <div className="friend-name">
                  <b>{friend.name}</b>
                  <small>
                    @{uname}
                    {friend.since ? ` · since ${formatShortDate(friend.since)}` : ''}
                  </small>
                </div>
                <div className="friend-row-actions">
                  <button className="button button-outline" onClick={() => onView(friend)}>View goals</button>
                  <button className="button button-danger-outline" onClick={() => onRemoveFriend(friend)}>Remove</button>
                </div>
              </div>
            );
          }) : (
            <p className="muted small">{loading ? 'Loading friends…' : 'No friends yet — add a friend by @username above.'}</p>
          )}
        </section>
      </div>
    </div>
  );
}

const demoFriendGoals = [
  {
    id: 'fg-1',
    title: 'Trail Season',
    description: 'Building endurance outdoors together.',
    priority: 'High',
    visibility: 'Shared',
    habits: [
      { id: 'fh-1', title: 'Run 5 km', type: 'Completed', priority: 'High', currentStreak: 6, checkedInToday: true, isActive: true },
      { id: 'fh-2', title: 'Stretch', type: 'Completed', priority: 'Medium', currentStreak: 14, checkedInToday: true, isActive: true },
      { id: 'fh-3', title: 'Drink water', type: 'Amount', unit: 'glasses', targetCount: 8, priority: 'Medium', currentStreak: 3, checkedInToday: false, isActive: true },
    ],
  },
  {
    id: 'fg-2',
    title: 'Reading Nook',
    description: 'Quiet evening reading habit.',
    priority: 'Medium',
    visibility: 'View',
    habits: [
      { id: 'fh-4', title: 'Read 20 pages', type: 'Amount', unit: 'pages', targetCount: 20, currentStreak: 9, checkedInToday: true, todayAmount: 20, isActive: true },
      { id: 'fh-5', title: 'Note one idea', type: 'Completed', currentStreak: 4, checkedInToday: false, isActive: true },
    ],
  },
];

function FriendGoalsPage({ friend, demoMode, categories, onBack, onError, onNotice }) {
  const [sortBy, setSortBy] = useState('date');
  const [goals, setGoals] = useState(() => (demoMode ? demoFriendGoals : []));
  const [loading, setLoading] = useState(!demoMode);
  const [openEditorGoalId, setOpenEditorGoalId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [draftAmounts, setDraftAmounts] = useState({});

  const uname = friend.username || friend.handle || 'friend';
  const initials = friend.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const loadFriendGoals = useCallback(async () => {
    if (demoMode) return;
    setLoading(true);
    try {
      const goalsData = await api.friendGoals(friend.id, sortBy);
      const habitLists = await Promise.all(
        goalsData.map((g) => api.habitsByGoal(g.id).catch(() => [])),
      );
      const categoriesById = Object.fromEntries((categories || []).map((c) => [c.id, c]));
      const enriched = goalsData.map((g, idx) => ({
        ...g,
        habits: (habitLists[idx] || []).map((h) => ({
          ...h,
          categoryName: h.categoryId ? (categoriesById[h.categoryId]?.name || '') : '',
          checkedInToday: Boolean(h.checkedInToday),
        })),
      }));
      setGoals(enriched);
    } catch (e) {
      if (e.status !== 401) onError(e.message);
    } finally {
      setLoading(false);
    }
  }, [demoMode, friend.id, sortBy, categories, onError]);

  useEffect(() => {
    loadFriendGoals();
  }, [loadFriendGoals]);

  async function toggleSharedHabit(goal, habit) {
    if (goal.visibility !== 'Shared' || busyKey) return;
    const key = `h:${habit.id}`;
    onError('');
    onNotice('');

    if (demoMode) {
      setGoals((items) => items.map((g) => (
        g.id !== goal.id
          ? g
          : {
            ...g,
            habits: g.habits.map((h) => (
              h.id !== habit.id
                ? h
                : {
                  ...h,
                  checkedInToday: !h.checkedInToday,
                  todayAmount: !h.checkedInToday && h.type === 'Amount' ? Number(draftAmounts[h.id] || h.targetCount || 1) : null,
                  currentStreak: !h.checkedInToday ? (h.currentStreak || 0) + 1 : Math.max(0, (h.currentStreak || 1) - 1),
                }
            )),
          }
      )));
      return;
    }

    setBusyKey(key);
    try {
      if (habit.checkedInToday) {
        await api.undoCheckInToday(habit.id);
        onNotice(`Undid today's check-in on "${habit.title}".`);
      } else if (habit.type === 'Amount') {
        const typed = draftAmounts[habit.id];
        const hasTyped = typed !== undefined && String(typed).trim() !== '';
        if (hasTyped) {
          const num = Number(typed);
          if (!Number.isFinite(num) || num <= 0) {
            onError(`Enter a positive amount (${habit.unit || 'units'}).`);
            return;
          }
          await api.checkInToday(habit.id, { amount: num });
        } else if (habit.targetCount > 0) {
          await api.checkInToday(habit.id, {});
        } else {
          onError(`Enter an amount (${habit.unit || 'units'}) to log "${habit.title}".`);
          return;
        }
        onNotice(`Logged "${habit.title}" on ${friend.name}'s shared goal!`);
      } else {
        await api.checkInToday(habit.id, {});
        onNotice(`Checked in "${habit.title}" on ${friend.name}'s shared goal!`);
      }
      await loadFriendGoals();
    } catch (e) {
      if (e.status !== 401) onError(e.message);
    } finally {
      setBusyKey(null);
    }
  }

  async function saveSharedGoalEdit(goal, formValues) {
    onError('');
    onNotice('');
    if (demoMode) {
      setGoals((items) => items.map((g) => (g.id === goal.id ? { ...g, ...formValues } : g)));
      setOpenEditorGoalId(null);
      onNotice(`Updated shared goal "${formValues.title}" (preview mode).`);
      return;
    }
    setBusyKey(`g:${goal.id}`);
    try {
      await api.updateGoal(goal.id, {
        title: formValues.title.trim(),
        description: formValues.description?.trim() || null,
        priority: formValues.priority,
        visibility: goal.visibility,
      });
      setOpenEditorGoalId(null);
      onNotice(`Updated shared goal "${formValues.title.trim()}".`);
      await loadFriendGoals();
    } catch (e) {
      if (e.status !== 401) onError(e.message);
    } finally {
      setBusyKey(null);
    }
  }

  async function addHabitToSharedGoal(goal, habitValues) {
    onError('');
    onNotice('');
    const isAmount = habitValues.type === 'Amount';
    if (demoMode) {
      setGoals((items) => items.map((g) => (
        g.id !== goal.id
          ? g
          : {
            ...g,
            habits: [
              ...g.habits,
              {
                id: `fh-${crypto.randomUUID()}`,
                title: habitValues.title.trim(),
                type: habitValues.type,
                unit: isAmount ? habitValues.unit.trim() : null,
                targetCount: isAmount && habitValues.targetCount ? Number(habitValues.targetCount) : null,
                priority: habitValues.priority,
                currentStreak: 0,
                checkedInToday: false,
                isActive: true,
              },
            ],
          }
      )));
      onNotice(`Added "${habitValues.title.trim()}" to "${goal.title}" (preview mode).`);
      return true;
    }
    setBusyKey(`add:${goal.id}`);
    try {
      await api.createHabit({
        goalId: goal.id,
        title: habitValues.title.trim(),
        type: habitValues.type,
        priority: habitValues.priority,
        unit: isAmount ? habitValues.unit.trim() : null,
        targetCount: isAmount && habitValues.targetCount ? Number(habitValues.targetCount) : null,
      });
      onNotice(`Added habit "${habitValues.title.trim()}" to "${goal.title}".`);
      await loadFriendGoals();
      return true;
    } catch (e) {
      if (e.status !== 401) onError(e.message);
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  async function removeSharedHabit(goal, habit) {
    if (!window.confirm(`Remove “${habit.title}” from “${goal.title}”?`)) return;
    onError('');
    onNotice('');
    if (demoMode) {
      setGoals((items) => items.map((g) => (
        g.id === goal.id ? { ...g, habits: g.habits.filter((h) => h.id !== habit.id) } : g
      )));
      return;
    }
    setBusyKey(`del:${habit.id}`);
    try {
      await api.removeHabitFromGoal(goal.id, habit.id);
      onNotice(`Removed "${habit.title}" from "${goal.title}".`);
      await loadFriendGoals();
    } catch (e) {
      if (e.status !== 401) onError(e.message);
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="friend-goals-page">
      <button className="back-link" onClick={onBack}>‹ &nbsp;Friends</button>
      <header className="friend-profile-head" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <span className="avatar avatar-large">{initials}</span>
          <div>
            <h1>{friend.name}’s <em>goals</em></h1>
            <p className="muted">@{uname} · private goals are hidden</p>
          </div>
        </div>
        <div className="sort-control">
          <span>Sort by</span>
          <div className="segmented">
            <button className={sortBy === 'date' ? 'selected' : ''} onClick={() => setSortBy('date')}>Date created</button>
            <button className={sortBy === 'priority' ? 'selected' : ''} onClick={() => setSortBy('priority')}>Priority</button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="loading">Loading {friend.name}’s visible goals…</div>
      ) : goals.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <p className="muted">{friend.name} doesn’t have any view-only or shared goals yet.</p>
        </div>
      ) : (
        <div className="friend-goal-grid">
          {goals.map((goal) => {
            const isShared = goal.visibility === 'Shared';
            const activeHabits = (goal.habits || []).filter((h) => h.isActive !== false);
            const doneToday = activeHabits.filter((h) => h.checkedInToday).length;
            const pct = activeHabits.length ? Math.round((doneToday / activeHabits.length) * 100) : 0;
            const isEditing = openEditorGoalId === goal.id;

            return (
              <article className="card friend-goal-card" key={goal.id}>
                <div className="goal-card-top">
                  <span className={`priority priority-${(goal.priority || 'medium').toLowerCase()}`}>{goal.priority || 'Medium'}</span>
                  <span className="category-tag">{isShared ? 'Shared · you can edit' : 'View only'}</span>
                </div>
                <h2>{goal.title}</h2>
                {goal.description && <p className="muted small" style={{ margin: '-8px 0 10px' }}>{goal.description}</p>}

                <div className="goal-progress-row">
                  <span>Today’s check-ins</span>
                  <b>{doneToday} of {activeHabits.length}</b>
                </div>
                <div className="progress-track"><i style={{ width: `${pct}%` }} /></div>

                <div className="friend-goal-habits">
                  {(goal.habits || []).length ? goal.habits.map((habit) => {
                    const rowBusy = busyKey === `h:${habit.id}`;
                    return (
                      <div className="shared-habit-row" key={habit.id}>
                        {isShared && (
                          <button
                            type="button"
                            className={`check-circle ${habit.checkedInToday ? 'checked' : ''}`}
                            disabled={rowBusy || habit.isActive === false}
                            onClick={() => toggleSharedHabit(goal, habit)}
                            title={habit.checkedInToday ? 'Undo today check-in' : `Check in ${habit.title}`}
                          >
                            {habit.checkedInToday ? <CheckMark /> : null}
                          </button>
                        )}
                        <div className="shared-habit-info">
                          <b>{habit.title}</b>
                          <small className="muted">
                            {habit.currentStreak || 0}-day streak
                            {habit.checkedInToday
                              ? (habit.type === 'Amount' && habit.todayAmount != null ? ` · ${habit.todayAmount} ${habit.unit} today` : ' · Done today')
                              : ''}
                          </small>
                        </div>
                        {isShared && habit.type === 'Amount' && !habit.checkedInToday && (
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            placeholder={habit.targetCount ? String(habit.targetCount) : habit.unit}
                            value={draftAmounts[habit.id] ?? (habit.targetCount ?? '')}
                            onChange={(e) => setDraftAmounts({ ...draftAmounts, [habit.id]: e.target.value })}
                            style={{ width: 64, height: 30, border: '1px solid #c7ccda', borderRadius: 6, textAlign: 'center', fontSize: 11 }}
                          />
                        )}
                        {isShared && (
                          <button
                            type="button"
                            className="inline-link"
                            disabled={busyKey === `del:${habit.id}`}
                            onClick={() => removeSharedHabit(goal, habit)}
                            title="Remove habit"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  }) : (
                    <p className="muted small" style={{ padding: '8px 0', margin: 0 }}>No habits in this goal yet.</p>
                  )}
                </div>

                {isShared ? (
                  <>
                    <button
                      type="button"
                      className={`button ${isEditing ? 'button-outline' : 'button-primary'} full`}
                      onClick={() => setOpenEditorGoalId(isEditing ? null : goal.id)}
                    >
                      {isEditing ? 'Close editor' : '✎ Edit goal & add habits'}
                    </button>
                    {isEditing && (
                      <SharedGoalEditor
                        goal={goal}
                        busy={busyKey === `g:${goal.id}` || busyKey === `add:${goal.id}`}
                        onSaveGoal={(vals) => saveSharedGoalEdit(goal, vals)}
                        onAddHabit={(vals) => addHabitToSharedGoal(goal, vals)}
                      />
                    )}
                  </>
                ) : (
                  <div className="view-only-message">◉ &nbsp;You can view this goal, not edit it</div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SharedGoalEditor({ goal, busy, onSaveGoal, onAddHabit }) {
  const [goalForm, setGoalForm] = useState({
    title: goal.title || '',
    description: goal.description || '',
    priority: goal.priority || 'Medium',
  });
  const [habitForm, setHabitForm] = useState({
    title: '',
    priority: 'Medium',
    type: 'Completed',
    unit: '',
    targetCount: '',
  });

  async function submitHabit(e) {
    e.preventDefault();
    const ok = await onAddHabit(habitForm);
    if (ok) setHabitForm({ title: '', priority: 'Medium', type: 'Completed', unit: '', targetCount: '' });
  }

  return (
    <div className="shared-editor-box">
      <form onSubmit={(e) => { e.preventDefault(); onSaveGoal(goalForm); }} style={{ display: 'grid', gap: 8 }}>
        <span className="eyebrow">Edit shared goal</span>
        <label>
          Title
          <input required maxLength="200" value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })} />
        </label>
        <label>
          Description
          <textarea rows="2" maxLength="1000" value={goalForm.description} onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })} />
        </label>
        <div className="shared-inline-row">
          <select value={goalForm.priority} onChange={(e) => setGoalForm({ ...goalForm, priority: e.target.value })}>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
          <button className="button button-primary" disabled={busy}>Save goal</button>
        </div>
      </form>

      <form onSubmit={submitHabit} style={{ display: 'grid', gap: 8, paddingTop: 10, borderTop: '1px dashed var(--line)' }}>
        <span className="eyebrow">Add habit to shared goal</span>
        <input
          required
          maxLength="200"
          placeholder="New habit title"
          value={habitForm.title}
          onChange={(e) => setHabitForm({ ...habitForm, title: e.target.value })}
        />
        <div className="shared-inline-row">
          <select value={habitForm.type} onChange={(e) => setHabitForm({ ...habitForm, type: e.target.value })}>
            <option value="Completed">Completed</option>
            <option value="Amount">By amount</option>
          </select>
          <select value={habitForm.priority} onChange={(e) => setHabitForm({ ...habitForm, priority: e.target.value })}>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        {habitForm.type === 'Amount' && (
          <div className="shared-inline-row">
            <input
              required
              maxLength="50"
              placeholder="Unit (e.g. pages)"
              value={habitForm.unit}
              onChange={(e) => setHabitForm({ ...habitForm, unit: e.target.value })}
            />
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Target (opt)"
              value={habitForm.targetCount}
              onChange={(e) => setHabitForm({ ...habitForm, targetCount: e.target.value })}
            />
          </div>
        )}
        <button className="button button-outline full" disabled={busy}>+ Add habit</button>
      </form>
    </div>
  );
}

function BadgesPage({ summary, catalog, earnedBadges, demoMode, onOpenHabit }) {
  const bestCurrent = summary.bestCurrentStreak || 0;
  const next = summary.nextMilestone;
  const progress = next ? Math.min(100, (bestCurrent / next.requiredStreak) * 100) : 100;

  return (
    <div className="page-wrap">
      <PageHead eyebrow="Streak milestones" title="Badges" />
      <section className="badge-banner">
        <div>
          <span className="eyebrow">Best active streak</span>
          <strong>{bestCurrent} <small>days</small></strong>
          <span className="muted small" style={{ color: '#c8cee0' }}>
            Best ever: {summary.bestLongestStreak || 0} days · {summary.totalBadgesEarned || 0} badge{summary.totalBadgesEarned === 1 ? '' : 's'} earned
          </span>
        </div>
        <div className="badge-next">
          <div>
            <span>{next ? `Next: ${next.name}` : 'All milestones reached!'}</span>
            <span>{next ? `${summary.daysToNextMilestone} day${summary.daysToNextMilestone === 1 ? '' : 's'} to go` : '1000 days'}</span>
          </div>
          <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
        </div>
      </section>

      <div className="badge-grid">
        {catalog.map((badge) => {
          const remaining = Math.max(0, badge.requiredStreak - bestCurrent);
          return (
            <article className={`card badge-card ${badge.isEarned ? 'earned' : 'locked'}`} key={badge.id || badge.requiredStreak}>
              <span className="badge-medal">{badge.requiredStreak}</span>
              <h2>{badge.name}</h2>
              <p>
                {badge.isEarned
                  ? `Earned ${formatShortDate(badge.firstEarnedAt)}${badge.earnedCount > 1 ? ` · ${badge.earnedCount} habits` : ''}`
                  : `${remaining} day${remaining === 1 ? '' : 's'} to go`}
              </p>
            </article>
          );
        })}
      </div>

      {!demoMode && earnedBadges.length > 0 && (
        <section className="badge-history-section">
          <h2>Your earned badges</h2>
          <div className="earned-badges-list">
            {earnedBadges.map((ub) => (
              <div className="earned-badge-row" key={ub.id}>
                <span className="badge-medal">{ub.requiredStreak}</span>
                <div>
                  <b>{ub.badgeName}</b>
                  <small>
                    <button className="inline-link" onClick={() => onOpenHabit(ub.habitId)}>{ub.habitTitle}</button>
                    {' · '}Earned {formatShortDate(ub.earnedAt)}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProfilePage({ user, demoMode, displayName, username, onSaveName, onDeleteAccount, onLogout }) {
  const [name, setName] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setName(displayName);
  }, [displayName]);

  const email = demoMode ? 'salma@example.com' : (user?.email || '');
  const initials = (name || displayName).split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';
  const sinceText = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveName(name);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDeleteAccount();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page-wrap">
      <header className="profile-head">
        <span className="avatar avatar-large">{initials}</span>
        <div>
          <h1>{displayName}</h1>
          <p className="muted">
            @{username}
            {demoMode ? ' · preview mode' : (sinceText ? ` · blooming since ${sinceText}` : '')}
          </p>
        </div>
      </header>
      <div className="profile-columns">
        <form className="card profile-form" onSubmit={submit}>
          <h2>Your details</h2>
          <label>
            Name
            <input
              required
              maxLength="100"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your display name"
            />
          </label>
          <label>
            Username
            <input value={username} readOnly />
            <small className="field-hint">Unique to you. Friends add you with it.</small>
          </label>
          <label>
            Email
            <input type="email" value={email} readOnly />
          </label>
          <button className="button button-primary" disabled={saving || name.trim() === displayName || !name.trim()}>
            {saving ? 'Saving…' : 'Save name'}
          </button>
        </form>
        <section className="card danger-card">
          <div>
            <h2>Delete account</h2>
            <p>This permanently removes your goals, habits, check-ins, streaks, badges, and friendships.</p>
          </div>
          <div className="profile-danger-actions">
            <button type="button" className="button button-danger-outline" disabled={deleting} onClick={handleDelete}>
              {deleting ? 'Deleting…' : 'Delete my account'}
            </button>
            <button type="button" className="button button-quiet" onClick={onLogout}>Sign out</button>
          </div>
        </section>
      </div>
    </div>
  );
}
