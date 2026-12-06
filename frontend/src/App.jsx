import { useCallback, useEffect, useState } from 'react';
import { api, getToken, getUser, signOut } from './api.js';

const NAV = [
  ['today', 'Today', '✳'], ['goals', 'Goals', '◎'], ['habits', 'Habits', '✓'],
  ['friends', 'Friends', '♧'], ['badges', 'Badges', '♙'], ['profile', 'Profile', '♙'],
];
const KEY = 'bloom-local-state';
const sampleHabits = [
  { id: 'walk', title: 'Morning walk', goal: 'Body & Energy', detail: '20 minutes', mode: 'Completed', priority: 'High', checked: true, streak: 12 },
  { id: 'water', title: 'Drink water', goal: 'Body & Energy', detail: 'glasses', mode: 'Amount', priority: 'Medium', checked: true, loggedAmount: 6, streak: 9 },
  { id: 'stretch', title: 'Stretch for 10 minutes', goal: 'Body & Energy', detail: '10 minutes', mode: 'Completed', priority: 'Low', checked: false, streak: 3 },
  { id: 'read', title: 'Read 30 pages', goal: 'Quiet Mind', detail: 'pages', mode: 'Amount', priority: 'Medium', checked: false, loggedAmount: 0, streak: 5 },
  { id: 'journal', title: 'Evening journal', goal: 'Quiet Mind', detail: 'minutes', mode: 'Completed', priority: 'Medium', checked: true, streak: 12 },
  { id: 'guitar', title: 'Practice guitar', goal: 'Craft', detail: 'minutes', mode: 'Amount', priority: 'High', checked: false, loggedAmount: 0, streak: 0 },
];
const sampleGoals = [
  { id: 'demo-1', title: 'Body & Energy', description: 'Take care of your body and find a little more energy each day.', priority: 'High', visibility: 'View', createdAt: '2026-11-17T00:00:00Z' },
  { id: 'demo-2', title: 'Quiet Mind', description: 'Make space to learn, reflect, and let your mind slow down.', priority: 'Medium', visibility: 'Private', createdAt: '2026-11-18T00:00:00Z' },
  { id: 'demo-3', title: 'Craft', description: 'Practice something creative, one small session at a time.', priority: 'High', visibility: 'Shared', createdAt: '2026-11-20T00:00:00Z' },
  { id: 'demo-4', title: 'Savings Season', description: 'Build a steady, thoughtful relationship with money.', priority: 'Low', visibility: 'View', createdAt: '2026-11-23T00:00:00Z' },
];
const badges = [3, 7, 30, 90, 180, 360, 720, 1000].map((days, index) => ({
  days, title: ['First Sprout', 'Week in Bloom', 'Month Gathered', 'Season Keeper', 'Half-Year Garden', 'Full Orchard', 'Two Winters', 'Thousand Days'][index],
}));

function readLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
  catch { return {}; }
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

export default function App() {
  const [user, setUser] = useState(getUser());
  const [demoMode, setDemoMode] = useState(() => localStorage.getItem('bloom-demo') === 'true');
  const [page, setPage] = useState(getToken() || localStorage.getItem('bloom-demo') === 'true' ? 'today' : 'login');
  const [goals, setGoals] = useState(() => readLocal().demoGoals || []);
  const [categories, setCategories] = useState([]);
  const [habits, setHabits] = useState(() => readLocal().habits || sampleHabits);
  const [friends, setFriends] = useState(() => readLocal().friends || [
    { name: 'Maya Samir', handle: 'maya.s', visibleGoals: 3 }, { name: 'Karim Fahy', handle: 'karim.f', visibleGoals: 2 }, { name: 'Dina Mostafa', handle: 'dina_m', visibleGoals: 1 },
  ]);
  const [sentRequests, setSentRequests] = useState(() => readLocal().sentRequests || []);
  const [friendRequests, setFriendRequests] = useState(() => readLocal().friendRequests || [
    { name: 'Noor Hassan', handle: 'noor.h' }, { name: 'Yusuf Adel', handle: 'yusuf_a' },
  ]);
  const [profile, setProfile] = useState(() => readLocal().profile || {});
  const [goalCategories, setGoalCategories] = useState(() => readLocal().goalCategories || {});
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);
  const [editingHabit, setEditingHabit] = useState(null);
  const [error, setError] = useState('');
  const [loadingGoals, setLoadingGoals] = useState(false);

  const persistLocal = useCallback((next) => {
    const current = readLocal();
    localStorage.setItem(KEY, JSON.stringify({ ...current, ...next }));
  }, []);
  const loadGoals = useCallback(async () => {
    if (!getToken()) return;
    setLoadingGoals(true);
    try { setGoals(await api.goals()); setError(''); }
    catch (e) { setError(`Goals could not be loaded: ${e.message}`); }
    finally { setLoadingGoals(false); }
  }, []);
  useEffect(() => {
    if (getToken()) {
      loadGoals();
      api.categories().then(setCategories).catch(() => setCategories([]));
    }
  }, [loadGoals]);
  useEffect(() => { persistLocal({ habits, friends, friendRequests, sentRequests, profile, goalCategories }); }, [habits, friends, friendRequests, sentRequests, profile, goalCategories, persistLocal]);

  const displayName = profile.name || user?.name || 'Salma Khaled';
  const username = profile.username || user?.username || 'salma.k';
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const checkedCount = habits.filter((habit) => habit.checked).length;
  const today = new Date();

  function logout() {
    signOut(); localStorage.removeItem('bloom-demo'); setDemoMode(false); setUser(null); setPage('login'); setGoals([]); setError('');
  }
  function enterDemo() {
    localStorage.setItem('bloom-demo', 'true');
    const previewGoals = readLocal().demoGoals || sampleGoals;
    persistLocal({ demoGoals: previewGoals });
    setDemoMode(true); setGoals(previewGoals); setGoalCategories({ 'demo-1': 'Health', 'demo-2': 'Mind', 'demo-3': 'Learning', 'demo-4': 'Finance', ...(readLocal().goalCategories || {}) }); setCategories([{ id: 'demo-health', name: 'Health' }, { id: 'demo-mind', name: 'Mind' }, { id: 'demo-learning', name: 'Learning' }, { id: 'demo-finance', name: 'Finance' }]);
    setPage('today');
  }
  async function authenticate(mode, values) {
    setError('');
    try {
      const nextUser = mode === 'register' ? await api.register(values) : await api.login(values.usernameOrEmail, values.password);
      localStorage.removeItem('bloom-demo'); setDemoMode(false); setUser(nextUser); setPage('today'); loadGoals();
      api.categories().then(setCategories).catch(() => {});
    } catch (e) { setError(e.message); }
  }
  async function saveGoal(values) {
    setError('');
    try {
      let category = values.category;
      if (demoMode && category && !categories.some((item) => item.name.toLowerCase() === category.toLowerCase())) {
        setCategories((items) => [...items, { id: `demo-${category.toLowerCase()}`, name: category }]);
      } else if (!demoMode && category && !categories.some((item) => item.name.toLowerCase() === category.toLowerCase())) {
        const createdCategory = await api.createCategory(category);
        setCategories((items) => [...items, createdCategory]);
        category = createdCategory.name;
      }
      const goalValues = { title: values.title, description: values.description, priority: values.priority, visibility: values.visibility };
      let saved;
      if (demoMode) {
        saved = editingGoal?.id ? { ...editingGoal, ...goalValues } : { ...goalValues, id: `demo-${crypto.randomUUID()}`, createdAt: new Date().toISOString() };
        setGoals((items) => editingGoal?.id ? items.map((item) => item.id === editingGoal.id ? saved : item) : [...items, saved]);
      } else {
        saved = editingGoal?.id ? (await api.updateGoal(editingGoal.id, goalValues), editingGoal) : await api.createGoal(goalValues);
      }
      if (saved?.id) setGoalCategories((items) => ({ ...items, [saved.id]: category || '' }));
      setEditingGoal(null); setPage('goals'); await loadGoals();
      if (demoMode) persistLocal({ demoGoals: editingGoal?.id ? goals.map((item) => item.id === editingGoal.id ? saved : item) : [...goals, saved] });
    } catch (e) { setError(e.message); }
  }
  async function removeGoal(goal) {
    if (goal.id && !window.confirm(`Delete “${goal.title}”?`)) return;
    try { if (!demoMode && goal.id) await api.deleteGoal(goal.id); setGoals((items) => items.filter((item) => item.id !== goal.id)); setHabits((items) => items.filter((habit) => habit.goal !== goal.title)); setSelectedGoal(null); setPage('goals'); await loadGoals(); if (demoMode) persistLocal({ demoGoals: goals.filter((item) => item.id !== goal.id) }); }
    catch (e) { setError(e.message); }
  }

  if (!getToken() && !demoMode) {
    return <AuthPage mode={page === 'register' ? 'register' : 'login'} onMode={setPage} onSubmit={authenticate} onDemo={enterDemo} error={error} />;
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('today'); }}><Icon name="Leaf"/><span>Bloom</span></a>
      <nav className="nav-list" aria-label="Main navigation">{NAV.map(([key, label]) => <button className={`nav-item ${page === key || (key === 'goals' && (page === 'goal-form' || page === 'goal-detail')) || (key === 'habits' && (page === 'habit-form' || page === 'habit-detail')) ? 'active' : ''}`} key={key} onClick={() => { setError(''); setPage(key); }}><Icon name={label}/><span>{label}</span></button>)}</nav>
      <div className="side-bottom"><div className="streak-card"><span className="eyebrow">Current streak</span><strong>12 <small>days</small></strong><span className="muted small">18 more for the 30-day badge</span></div><button className="user-mini" onClick={() => setPage('profile')}><span className="avatar avatar-small">{initials}</span><span><b>{displayName}</b><small>@{username}</small></span></button></div>
    </aside>
    <main className="main-area">
      <div className="mobile-top"><a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('today'); }}><Icon name="Leaf"/><span>Bloom</span></a><button className="button button-quiet" onClick={logout}>Sign out</button></div>
      {error && <div className="alert" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
      {page === 'today' && <TodayPage user={displayName} date={today} habits={habits} goals={goals} checkedCount={checkedCount} onToggle={(id) => setHabits((items) => items.map((habit) => habit.id === id ? { ...habit, checked: !habit.checked } : habit))} onLog={(id, amount) => setHabits((items) => items.map((habit) => habit.id === id ? { ...habit, checked: true, loggedAmount: Number(amount) || 0 } : habit))} onAddHabit={() => { setEditingHabit(null); setPage('habit-form'); }} onOpenGoal={(goal) => { setSelectedGoal(goal); setPage('goal-detail'); }} />}
      {page === 'goals' && <GoalsPage goals={goals} loading={loadingGoals} categories={categories} goalCategories={goalCategories} onAdd={() => { setEditingGoal(null); setPage('goal-form'); }} onOpen={(goal) => { setSelectedGoal(goal); setPage('goal-detail'); }} />}
      {page === 'goal-form' && <GoalForm goal={editingGoal} categories={categories} goalCategory={goalCategories[editingGoal?.id] || ''} habits={habits.filter((habit) => habit.goal === editingGoal?.title)} onSave={saveGoal} onCancel={() => setPage('goals')} onDelete={() => editingGoal && removeGoal(editingGoal)} onAddHabit={() => { if (editingGoal) { setEditingHabit({ title: '', goal: editingGoal.title, detail: '', mode: 'Completed', priority: 'Medium' }); setPage('habit-form'); } }} />}
      {page === 'goal-detail' && <GoalDetail key={selectedGoal?.id || 'empty'} goal={selectedGoal} habits={habits} category={goalCategories[selectedGoal?.id] || 'Health'} onBack={() => setPage('goals')} onEdit={() => { setEditingGoal(selectedGoal); setPage('goal-form'); }} onDelete={() => selectedGoal && removeGoal(selectedGoal)} onHabit={(habit) => { setEditingHabit(habit || { title: '', goal: selectedGoal?.title || '', detail: '', mode: 'Completed', priority: 'Medium' }); setPage('habit-form'); }} onRemoveHabit={(habit) => { if (window.confirm(`Remove “${habit.title}” from this goal?`)) setHabits((items) => items.filter((item) => item.id !== habit.id)); }} onVisibility={async (visibility) => { if (!selectedGoal?.id) return; if (demoMode) { const changed = { ...selectedGoal, visibility }; setSelectedGoal(changed); setGoals((items) => items.map((item) => item.id === changed.id ? changed : item)); persistLocal({ demoGoals: goals.map((item) => item.id === changed.id ? changed : item) }); return; } try { await api.updateGoal(selectedGoal.id, { title: selectedGoal.title, description: selectedGoal.description, priority: selectedGoal.priority, visibility }); setSelectedGoal({ ...selectedGoal, visibility }); await loadGoals(); } catch (e) { setError(e.message); } }} />}
      {page === 'habits' && <HabitsPage habits={habits} onToggle={(id) => setHabits((items) => items.map((habit) => habit.id === id ? { ...habit, checked: !habit.checked } : habit))} onAdd={() => { setEditingHabit(null); setPage('habit-form'); }} onOpen={(habit) => { setEditingHabit(habit); setPage('habit-detail'); }} />}
      {page === 'habit-form' && <HabitForm habit={editingHabit} goals={goals} onCreateGoal={() => { setEditingGoal(null); setPage('goal-form'); }} onCancel={() => setPage(editingHabit ? 'habit-detail' : 'habits')} onDelete={() => { if (window.confirm(`Delete “${editingHabit?.title}”?`)) setHabits((items) => items.filter((item) => item.id !== editingHabit?.id)); setPage('habits'); }} onSave={(habit) => { setHabits((items) => editingHabit ? items.map((item) => item.id === editingHabit.id ? { ...item, ...habit, id: item.id } : item) : [...items, { ...habit, id: crypto.randomUUID(), checked: false, streak: 0 }]); setPage('habits'); }} />}
      {page === 'habit-detail' && editingHabit && <HabitDetail habit={habits.find((item) => item.id === editingHabit.id) || editingHabit} onBack={() => setPage('habits')} onEdit={() => setPage('habit-form')} onModeChange={(mode) => setHabits((items) => items.map((habit) => habit.id === editingHabit.id ? { ...habit, mode } : habit))} onToggle={() => setHabits((items) => items.map((habit) => habit.id === editingHabit.id ? { ...habit, checked: !habit.checked } : habit))} onLog={(amount) => setHabits((items) => items.map((habit) => habit.id === editingHabit.id ? { ...habit, checked: true, loggedAmount: amount } : habit))} />}
      {page === 'friends' && <FriendsPage friends={friends} requests={friendRequests} sentRequests={sentRequests} onAdd={(name) => { const handle = name.trim().replace(/^@/, ''); if (handle) setSentRequests((items) => [...items, { name: handle, handle: handle.toLowerCase().replace(/\s+/g, '.') }]); }} onAccept={(request) => { setFriends((items) => [...items, request]); setFriendRequests((items) => items.filter((item) => item.handle !== request.handle)); }} onDecline={(request) => setFriendRequests((items) => items.filter((item) => item.handle !== request.handle))} onView={(friend) => { setSelectedFriend(friend); setPage('friend-profile'); }} />}
      {page === 'friend-profile' && selectedFriend && <FriendGoalsPage friend={selectedFriend} onBack={() => setPage('friends')} />}
      {page === 'badges' && <BadgesPage checkedCount={12} />}
      {page === 'profile' && <ProfilePage user={user} profile={profile} onSave={setProfile} onLogout={logout} />}
    </main>
    <nav className="mobile-nav">{NAV.map(([key, label]) => <button className={page === key ? 'active' : ''} key={key} onClick={() => setPage(key)}><Icon name={label}/><span>{label}</span></button>)}</nav>
  </div>;
}

function AuthPage({ mode, onMode, onSubmit, onDemo, error }) {
  const [values, setValues] = useState({ name: '', username: '', email: '', password: '', usernameOrEmail: '' });
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';
  async function submit(event) {
    event.preventDefault(); setBusy(true);
    await onSubmit(mode, isRegister ? values : { ...values, usernameOrEmail: values.usernameOrEmail });
    setBusy(false);
  }
  return <div className={`auth-screen ${isRegister ? 'register-screen' : ''}`}><section className="auth-brand-panel"><a className="brand" href="#"><Icon name="Leaf"/><span>Bloom</span></a>{isRegister ? <><div className="auth-copy register-copy"><h1>Start your <em>first bloom.</em></h1><ul><li>Set goals and group habits inside them</li><li>Check in daily, by completion or by amount</li><li>Earn badges as your streaks grow</li></ul></div><button className="register-signin" onClick={() => onMode('login')}>Already growing? <u>Sign in</u></button></> : <><div className="auth-copy"><h1>Small habits, <em>blooming</em> day by day.</h1><p>Plant a goal, tend its habits, and watch your streaks grow into badges. Share the season with friends.</p></div><div className="auth-dots"><i/><i/><i/><i/></div></>}</section><section className="auth-form-panel"><form className="auth-form" onSubmit={submit}><span className="eyebrow">{isRegister ? 'Create account' : 'Welcome back'}</span><h2>{isRegister ? 'Join Bloom' : 'Sign in'}</h2>{error && <div className="alert" role="alert">{error}</div>}{isRegister && <><label>Name<input required autoComplete="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} placeholder="Your name"/></label><label>Username<input required minLength="3" autoComplete="username" value={values.username} onChange={(e) => setValues({ ...values, username: e.target.value })} placeholder="Choose a username"/><small className="field-hint">Usernames are unique and friends add you by it.</small></label><label>Email<input required type="email" autoComplete="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} placeholder="you@example.com"/></label></>}{!isRegister && <label>Username<input required autoComplete="username" value={values.usernameOrEmail} onChange={(e) => setValues({ ...values, usernameOrEmail: e.target.value })} placeholder="Your username or email"/></label>}<label>Password<input required type="password" minLength={isRegister ? 8 : 1} autoComplete={isRegister ? 'new-password' : 'current-password'} value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} placeholder={isRegister ? 'At least 8 characters' : '••••••••'}/></label><button className="button button-primary full" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button><p className="auth-switch">{isRegister ? 'Already have an account?' : 'New here?'} <button type="button" onClick={() => { onMode(isRegister ? 'login' : 'register'); }}> {isRegister ? 'Sign in' : 'Create an account'}</button></p>{!isRegister && <button className="auth-preview" type="button" onClick={onDemo}>Explore a preview of the app</button>}</form></section></div>;
}

function PageHead({ eyebrow, title, action, children }) {
  return <header className="page-head"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{children}</div>{action}</header>;
}

function Stat({ label, value, suffix, note, progress }) {
  return <div className="stat-card"><span className="eyebrow">{label}</span><div className="stat-number">{value}<small>{suffix}</small></div>{progress != null && <div className="progress-track"><i style={{ width: `${progress}%` }}/></div>}{note && <span className="muted small">{note}</span>}</div>;
}

function TodayPage({ user, date, habits, goals, checkedCount, onToggle, onLog, onAddHabit, onOpenGoal }) {
  const [day, setDay] = useState('Today');
  const [yesterday, setYesterday] = useState(() => Object.fromEntries(habits.map((habit) => [habit.id, false])));
  const [amounts, setAmounts] = useState(() => Object.fromEntries(habits.map((habit) => [habit.id, habit.loggedAmount || 0])));
  const groupNames = [...new Set(habits.map((habit) => habit.goal || 'Everyday'))];
  const dateText = day === 'Today' ? date : new Date(date.getTime() - 86400000);
  const groups = { 'Body & Energy': 'Health · friends can view', 'Quiet Mind': 'Mind · private', Craft: 'Learning · shared with friends' };
  return <div className="page-wrap"><PageHead eyebrow={dateText.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} title={<>{`Good ${date.getHours() < 12 ? 'morning' : date.getHours() < 18 ? 'afternoon' : 'evening'}, `}<em>{user.split(' ')[0]}</em></>} action={<div className="segmented"><button className={day === 'Today' ? 'selected' : ''} onClick={() => setDay('Today')}>Today</button><button className={day === 'Yesterday' ? 'selected' : ''} onClick={() => setDay('Yesterday')}>Yesterday</button></div>}/><section className="stats-grid"><Stat label="Checked in today" value={checkedCount} suffix={`of ${habits.length}`}/><Stat label="Current streak" value="12" suffix="days" note="One check-in keeps it alive"/><Stat label="Next badge" value="30-day streak" progress={40} note="18 days to go"/></section>{groupNames.length === 0 ? <EmptyState title="Start with one small habit" body="A little care, repeated daily, turns into something wonderful." action={onAddHabit} actionText="Add your first habit"/> : groupNames.map((group) => { const entries = habits.filter((habit) => (habit.goal || 'Everyday') === group); const done = entries.filter((habit) => day === 'Today' ? habit.checked : yesterday[habit.id]).length; const relatedGoal = goals.find((goal) => goal.title === group); return <section className="card habit-group" key={group}><div className="group-head"><button className="text-title" onClick={() => relatedGoal && onOpenGoal(relatedGoal)}>{group}</button><span className="muted small">{groups[group] || (relatedGoal?.visibility === 'Private' ? 'Private' : 'Health · friends can view')}</span><div className="group-progress"><div className="progress-track"><i style={{ width: `${entries.length ? done / entries.length * 100 : 0}%` }}/></div><small>{done} of {entries.length}</small></div></div>{entries.map((habit) => { const checked = day === 'Today' ? habit.checked : yesterday[habit.id]; const toggle = () => day === 'Today' ? onToggle(habit.id) : setYesterday((items) => ({ ...items, [habit.id]: !items[habit.id] })); const log = () => day === 'Today' ? onLog(habit.id, amounts[habit.id]) : setYesterday((items) => ({ ...items, [habit.id]: true })); return <div className="habit-row today-row" key={habit.id}><button className={`check-circle ${checked ? 'checked' : ''}`} onClick={toggle} aria-label={checked ? `Undo ${habit.title}` : `Check in ${habit.title}`}>{checked ? '✓' : ''}</button><div className="today-habit-copy"><b>{habit.title}</b><div><span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'}</span><small>{habit.streak || 0}-day streak</small></div></div>{habit.mode === 'Amount' ? <div className="today-amount"><input aria-label={`Amount for ${habit.title}`} type="number" min="0" value={amounts[habit.id] || ''} onChange={(e) => setAmounts({ ...amounts, [habit.id]: e.target.value })}/><span>{habit.detail}</span><button className="button button-soft" onClick={log}>{checked ? 'Update' : 'Log'}</button></div> : <button className={`button ${checked ? 'button-soft' : 'button-primary'}`} onClick={toggle}>{checked ? `Done ${day.toLowerCase()}` : `Mark ${day.toLowerCase()}`}</button>}</div>; })}</section>; })}</div>;
}

function GoalsPage({ goals, loading, categories, goalCategories, onAdd, onOpen }) {
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const categoryNames = [...new Set(['Health', 'Mind', 'Learning', 'Finance', ...categories.map((item) => item.name)])];
  const filtered = goals.filter((goal) => category === 'All' || (goalCategories[goal.id] || 'Health') === category);
  const sorted = [...filtered].sort((a, b) => sortBy === 'priority' ? ({ High: 0, Medium: 1, Low: 2 }[a.priority] ?? 1) - ({ High: 0, Medium: 1, Low: 2 }[b.priority] ?? 1) : new Date(b.createdAt) - new Date(a.createdAt));
  return <div className="page-wrap"><PageHead eyebrow="Your garden" title="Goals" action={<button className="button button-primary" onClick={onAdd}><Icon name="Plus"/> New goal</button>}/><div className="goals-toolbar"><div className="category-filters">{['All', ...categoryNames].map((item) => <button className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div><div className="sort-control"><span>Sort by</span><div className="segmented"><button className={sortBy === 'date' ? 'selected' : ''} onClick={() => setSortBy('date')}>Date created</button><button className={sortBy === 'priority' ? 'selected' : ''} onClick={() => setSortBy('priority')}>Priority</button></div></div></div>{loading ? <div className="loading">Gathering your goals…</div> : sorted.length ? <div className="goal-grid">{sorted.map((goal) => <button className="card goal-card" key={goal.id} onClick={() => onOpen(goal)}><div className="goal-card-top"><span className="category-tag">{goalCategories[goal.id] || 'Health'}</span><span className={`priority priority-${(goal.priority || 'medium').toLowerCase()}`}>{goal.priority || 'Medium'}</span></div><h2>{goal.title}</h2><p>{goal.description || 'A goal is a small promise to your future self.'}</p><div className="goal-progress-row"><span>Today’s check-ins</span><b>0 of 0</b></div><div className="progress-track"><i style={{ width: '0%' }}/></div><div className="goal-card-bottom"><span>{habitsCount(goal.title)} habits</span><span>{goal.visibility === 'Private' ? '⌑ Private' : '◉ Friends can view'}</span></div></button>)}</div> : <EmptyState title="Give your days a little direction" body={goals.length ? 'No goals in this category yet.' : 'Choose something you’d like to grow, then build a few gentle habits around it.'} action={onAdd} actionText="Create a goal"/>}</div>;
}

function habitsCount(title) {
  const local = readLocal().habits || sampleHabits;
  return local.filter((habit) => habit.goal === title).length;
}

function EmptyState({ title, body, action, actionText }) {
  return <div className="empty-state"><span className="empty-flower"><Icon name="Leaf"/></span><h2>{title}</h2><p>{body}</p><button className="button button-primary" onClick={action}><Icon name="Plus"/>{actionText}</button></div>;
}

function GoalForm({ goal, categories, goalCategory, habits, onSave, onCancel, onDelete, onAddHabit }) {
  const [values, setValues] = useState({ title: goal?.title || '', description: goal?.description || '', category: goalCategory || '', priority: goal?.priority || 'Medium', visibility: goal?.visibility || 'View' });
  const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); await onSave({ title: values.title, description: values.description || null, category: values.category, priority: values.priority, visibility: values.visibility }); setBusy(false); }
  return <div className="page-wrap"><button className="back-link" onClick={onCancel}>‹ &nbsp;All goals</button><PageHead eyebrow={goal ? 'Edit goal' : 'New intention'} title={goal ? 'Shape your goal' : 'Plant a new goal'}/><form onSubmit={submit} className="editor-layout"><section className="card editor-card"><label>Goal name<input required maxLength="200" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} placeholder="What would you like to grow?"/></label><div className="form-columns"><label>Category{categories.length ? <select value={values.category} onChange={(e) => setValues({ ...values, category: e.target.value })}><option value="">Choose a category</option>{categories.map((category) => <option key={category.id}>{category.name}</option>)}</select> : <input value={values.category} onChange={(e) => setValues({ ...values, category: e.target.value })} placeholder="e.g. Health"/>}</label><label>Priority<div className="segmented priority-control">{['High', 'Medium', 'Low'].map((priority) => <button type="button" className={values.priority === priority ? 'selected' : ''} onClick={() => setValues({ ...values, priority })} key={priority}>{priority}</button>)}</div></label></div><fieldset><legend>Visibility (applies to all habits in this goal)</legend>{[['View', 'View only', 'Friends can see the goal but cannot change it. This is the default.'], ['Private', 'Private', 'Only you can see it. Friends will not find it.'], ['Shared', 'Shared', 'Friends can see it and edit it, including its habits.']].map(([value, label, note]) => <label className={`visibility-choice ${values.visibility === value ? 'chosen' : ''}`} key={value}><input type="radio" name="visibility" value={value} checked={values.visibility === value} onChange={() => setValues({ ...values, visibility: value })}/><span><b>{label}</b><small>{note}</small></span></label>)}</fieldset><div className="editor-actions"><button type="button" className="button button-outline" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save goal'}</button></div></section><aside className="goal-editor-side"><section className="card editor-aside"><h3>Habits in this goal</h3>{habits.map((habit) => <div className="side-habit" key={habit.id}><span className="side-check">{habit.checked ? '✓' : ''}</span>{habit.title}</div>)}<button type="button" className="button button-dashed" onClick={onAddHabit} disabled={!goal}>＋ &nbsp;New habit</button>{!goal && <small className="field-hint">Save the goal before adding habits.</small>}</section>{goal && <button type="button" className="button button-danger-outline full" onClick={onDelete}>Delete goal</button>}</aside></form></div>;
}

function GoalDetail({ goal, habits, category, onBack, onEdit, onDelete, onHabit, onRemoveHabit, onVisibility }) {
  const [visibility, setVisibility] = useState(goal?.visibility || 'View');
  if (!goal) return <div className="page-wrap"><button className="back-link" onClick={onBack}>‹ &nbsp;All goals</button><EmptyState title="Choose a goal" body="Select a goal from your list to see its details." action={onBack} actionText="Back to goals"/></div>;
  const list = habits.filter((habit) => habit.goal === goal.title);
  const complete = list.filter((habit) => habit.checked).length;
  return <div className="page-wrap"><button className="back-link" onClick={onBack}>‹ &nbsp;All goals</button><div className="detail-heading"><div><div className="detail-tags"><span className="category-tag">{category}</span><span className="priority priority-high">{goal.priority || 'Medium'} priority</span></div><h1>{goal.title}</h1></div><div className="detail-actions"><button className="button button-outline" onClick={onEdit}>Edit goal</button><button className="button button-primary" onClick={() => onHabit(null)}>Add habit</button></div></div><div className="goal-detail-grid"><div><section className="goal-progress-banner"><span className="eyebrow">Today’s progress</span><div className="goal-progress-banner-row"><strong>{complete} <small>of {list.length} habits checked in</small></strong><div className="progress-track"><i style={{ width: `${list.length ? complete / list.length * 100 : 0}%` }}/></div></div></section><section className="card goal-habit-list">{list.length ? list.map((habit) => <div className="goal-habit-item" key={habit.id}><div><b>{habit.title}</b><div className="habit-subline"><span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'}</span><small>{habit.mode === 'Amount' ? `By amount · ${habit.detail}` : 'Completed'}</small></div><small>{habit.streak || 0}-day streak</small></div><div className="goal-habit-actions"><strong>{habit.checked ? habit.mode === 'Amount' ? `${habit.loggedAmount || 0} ${habit.detail} today` : 'Done today' : 'Not yet'}</strong><button className="button button-outline" onClick={() => onRemoveHabit(habit)}>− &nbsp;Remove</button></div></div>) : <p className="muted">Add the habits that will help you grow this goal.</p>}<div className="goal-habit-footer"><p>Every habit belongs to a goal. Removing one asks you to move it to another goal.</p><button className="button button-dashed" onClick={() => onHabit(null)}>Add an existing habit</button></div></section></div><aside className="card visibility-card"><h2>Who can see this</h2><p className="muted">Visibility applies to every habit in this goal.</p>{[['View', 'View only', 'Friends can see this goal but cannot change it. This is the default.'], ['Private', 'Private', 'Only you can see it. Friends will not find it.'], ['Shared', 'Shared', 'Friends can see it and edit it, including its habits.']].map(([value, label, note]) => <label className={`visibility-choice ${visibility === value ? 'chosen dark-choice' : ''}`} key={value}><input type="radio" name="goal-visibility" checked={visibility === value} onChange={() => { setVisibility(value); onVisibility(value); }}/><span><b>{label}</b><small>{note}</small></span></label>)}</aside></div><div className="detail-bottom"><button className="button button-danger-outline" onClick={onDelete}>Delete goal</button></div></div>;
}

function HabitsPage({ habits, onToggle, onAdd, onOpen }) {
  return <div className="page-wrap"><PageHead eyebrow="Show up, in small ways" title="Your habits" action={<button className="button button-primary" onClick={onAdd}><Icon name="Plus"/> New habit</button>}/><div className="habits-overview"><Stat label="Today's check-ins" value={habits.filter((h) => h.checked).length} suffix={`of ${habits.length}`}/><Stat label="Your rhythm" value="12" suffix="days" note="Your current streak"/></div><section className="card habits-list-card">{habits.map((habit) => <div className="habit-row" key={habit.id}><button className={`check-circle ${habit.checked ? 'checked' : ''}`} onClick={() => onToggle(habit.id)} aria-label={`Check in ${habit.title}`}>{habit.checked ? '✓' : ''}</button><button className="habit-row-title link-button" onClick={() => onOpen(habit)}>{habit.title}</button><span className="habit-detail muted">{habit.goal || 'Everyday'} · {habit.detail}</span><span className={`status-pill ${habit.checked ? 'done' : ''}`}>{habit.checked ? 'Done today' : 'Not yet'}</span></div>)}</section></div>;
}

function HabitForm({ habit, goals, onCreateGoal, onCancel, onDelete, onSave }) {
  const [values, setValues] = useState({ title: habit?.title || '', detail: habit?.detail || '', goal: habit?.goal || goals[0]?.title || '', mode: habit?.mode || 'Completed', priority: habit?.priority || 'Medium' });
  return <div className="page-wrap"><button className="back-link" onClick={onCancel}>‹ &nbsp;Back</button><PageHead eyebrow="Edit habit" title={<>Plant a <em>habit</em></>}/><form className="habit-editor-layout" onSubmit={(e) => { e.preventDefault(); onSave(values); }}><section className="card habit-editor"><label>Habit name<input required maxLength="120" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} placeholder="e.g. Read 30 pages"/></label><label>Goal <span className="required-hint">(required)</span><select required value={values.goal} onChange={(e) => setValues({ ...values, goal: e.target.value })}><option value="">Choose a goal</option>{goals.map((goal) => <option key={goal.id}>{goal.title}</option>)}</select><small>Every habit lives inside one goal and follows that goal’s visibility.</small>{goals.length === 0 && <button type="button" className="inline-link" onClick={onCreateGoal}>Create a goal first</button>}</label><label>Priority<div className="segmented priority-control">{['High', 'Medium', 'Low'].map((priority) => <button type="button" className={values.priority === priority ? 'selected' : ''} onClick={() => setValues({ ...values, priority })} key={priority}>{priority}{priority === 'Medium' ? ' (default)' : ''}</button>)}</div></label><fieldset><legend>How do you check in?</legend><div className="mode-options">{[['Completed', 'A simple done for the day. We count days completed.'], ['Amount', 'Log any number each day. We show your daily average.']].map(([mode, note]) => <label className={`visibility-choice ${values.mode === mode ? 'chosen' : ''}`} key={mode}><input type="radio" name="habit-mode" checked={values.mode === mode} onChange={() => setValues({ ...values, mode })}/><span><b>{mode === 'Amount' ? 'By amount' : mode}</b><small>{note}</small></span></label>)}</div></fieldset>{values.mode === 'Amount' && <label>Unit<input required value={values.detail} onChange={(e) => setValues({ ...values, detail: e.target.value })} placeholder="pages"/><small>You can enter any amount when you check in.</small></label>}<div className="editor-actions"><button type="button" className="button button-outline" onClick={onCancel}>Cancel</button><button className="button button-primary">Save habit</button></div></section><aside className="habit-editor-preview"><section className="habit-preview"><span className="eyebrow">Preview</span><h2>{values.title || 'Your new habit'}</h2><p>{values.goal || 'Choose a goal'} · {values.priority} · {values.mode === 'Amount' ? `log in ${values.detail || 'units'}` : 'completed'}</p><div className="preview-quick"><span/>{values.mode === 'Amount' ? <button type="button">Log</button> : null}</div></section><button className="button button-primary full">Save habit</button>{habit && <button type="button" className="button button-danger-outline full" onClick={onDelete}>Delete habit</button>}</aside></form></div>;
}

function HabitDetail({ habit, onBack, onEdit, onModeChange, onToggle, onLog }) {
  const [day, setDay] = useState('Today');
  const [amount, setAmount] = useState(habit.loggedAmount || 0);
  const [mode, setMode] = useState(habit.mode || 'Completed');
  const cells = Array.from({ length: 35 }, (_, index) => (index * 17 + habit.title.length * 5) % 7);
  return <div className="page-wrap"><button className="back-link" onClick={onBack}>‹ &nbsp;{habit.goal || 'Habits'}</button><div className="habit-detail-heading"><div><div className="detail-tags"><span className={`priority priority-${(habit.priority || 'medium').toLowerCase()}`}>{habit.priority || 'Medium'} priority</span><span className="category-tag">{mode === 'Amount' ? `By amount · ${habit.detail}` : 'Completed'}</span></div><h1>{habit.title}</h1></div><div className="habit-detail-actions"><div className="segmented"><button className={mode === 'Amount' ? 'selected' : ''} onClick={() => { setMode('Amount'); onModeChange('Amount'); }}>By amount</button><button className={mode !== 'Amount' ? 'selected' : ''} onClick={() => { setMode('Completed'); onModeChange('Completed'); }}>Completed</button></div><button className="button button-outline" onClick={onEdit}>Edit habit</button></div></div><section className="habit-stats"><Stat label="Current streak" value={habit.streak || 0} suffix="days" note="One check-in a day counts"/><Stat label="Average per day" value={mode === 'Amount' ? (habit.loggedAmount || 27) : '1'} suffix={mode === 'Amount' ? `${habit.detail} / day` : 'check-in'}/><Stat label="Best streak" value="21" suffix="days"/></section><div className="habit-history-layout"><section className="card checkin-card"><h2>Check in</h2><div className="segmented day-toggle"><button className={day === 'Today' ? 'selected' : ''} onClick={() => setDay('Today')}>Today</button><button className={day === 'Yesterday' ? 'selected' : ''} onClick={() => setDay('Yesterday')}>Yesterday</button></div>{mode === 'Amount' ? <label>How much did you do?<div className="amount-input-row"><input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)}/><span>{habit.detail}</span></div></label> : <p className="muted">Mark this habit complete for {day.toLowerCase()}.</p>}<button className="button button-primary full" onClick={() => mode === 'Amount' ? onLog(amount) : onToggle()}>{mode === 'Amount' ? `Log ${habit.detail || 'amount'}` : `Mark ${day.toLowerCase()} complete`}</button><small className="field-hint">Missed yesterday? Switch to Yesterday and check in for it.</small></section><section className="card heatmap-card"><div className="heatmap-head"><h2>Last 5 weeks</h2><small>Darker means more</small></div><div className="heatmap-days">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => <span key={name}>{name}</span>)}</div><div className="heatmap-grid">{cells.map((intensity, index) => <i className={`heat-${intensity}`} key={index} title={`${intensity} check-ins`}/>)}</div></section></div></div>;
}

function FriendsPage({ friends, requests, sentRequests, onAdd, onAccept, onDecline, onView }) {
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  function add(e) { e.preventDefault(); onAdd(name); setNotice('Request saved in this browser preview. Friend requests are not connected to the API yet.'); setName(''); }
  return <div className="page-wrap"><PageHead eyebrow="Your circle" title="Friends"/><form className="friend-request-form" onSubmit={add}><label htmlFor="friend-name">Add a friend by username</label><div><input id="friend-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="@username" required/><button className="button button-pink">Send request</button></div>{notice && <small role="status">{notice}</small>}</form><div className="friend-columns"><section className="card friends-list-card"><h2>Requests <small>· {requests.length}</small></h2>{requests.length ? requests.map((friend) => <div className="friend-line" key={friend.handle}><span className="avatar">{friend.name.split(' ').map((word) => word[0]).join('').slice(0, 2)}</span><div className="friend-name"><b>{friend.name}</b><small>@{friend.handle}</small></div><div className="friend-row-actions"><button className="button button-primary" onClick={() => onAccept(friend)}>Accept</button><button className="button button-outline" onClick={() => onDecline(friend)}>Decline</button></div></div>) : <p className="muted small">No pending requests.</p>}<div className="sent-request"><b>Sent requests:</b> {sentRequests.length ? sentRequests.map((friend) => `@${friend.handle}`).join(', ') : 'none'} · waiting for a reply</div></section><section className="card friends-list-card"><h2>Friends <small>· {friends.length}</small></h2>{friends.map((friend) => <div className="friend-line" key={friend.handle}><span className="avatar">{friend.name.split(' ').map((word) => word[0]).join('').slice(0, 2)}</span><div className="friend-name"><b>{friend.name}</b><small>@{friend.handle}</small></div><span className="muted small">{friend.visibleGoals || 1} goals visible</span><button className="button button-outline" onClick={() => onView(friend)}>View goals</button></div>)}</section></div></div>;
}

function FriendGoalsPage({ friend, onBack }) {
  const goals = [
    { title: 'Trail Season', category: 'Health', visibility: 'Shared · you can edit', count: '2 of 3', habits: ['Run 5 km', 'Stretch', 'Sleep by 11'], streaks: [6, 14, 3] },
    { title: 'Reading Nook', category: 'Mind', visibility: 'View only', count: '1 of 2', habits: ['Read 20 pages', 'Note one idea'], streaks: [9, 4] },
    { title: 'Pantry Savings', category: 'Finance', visibility: 'View only', count: '1 of 1', habits: ['Log expenses'], streaks: [21] },
  ];
  return <div className="friend-goals-page"><button className="back-link" onClick={onBack}>‹ &nbsp;Friends</button><header className="friend-profile-head"><span className="avatar avatar-large">{friend.name.split(' ').map((word) => word[0]).join('').slice(0, 2)}</span><div><h1>{friend.name}’s <em>goals</em></h1><p className="muted">@{friend.handle} · private goals are not shown</p></div></header><div className="friend-goal-grid">{goals.slice(0, friend.visibleGoals || 3).map((goal) => <article className="card friend-goal-card" key={goal.title}><div className="goal-card-top"><span className="category-tag">{goal.category}</span><span className="priority priority-high">{goal.visibility}</span></div><h2>{goal.title}</h2><div className="goal-progress-row"><span>Today’s check-ins</span><b>{goal.count}</b></div><div className="progress-track"><i style={{ width: goal.count === '1 of 1' ? '100%' : '66%' }}/></div><div className="friend-goal-habits">{goal.habits.map((habit, index) => <div key={habit}><span>{habit}</span><small>{goal.streaks[index]}-day streak</small></div>)}</div>{goal.visibility.startsWith('Shared') ? <button className="button button-primary full" disabled title="Shared goal edits are not connected to the API yet">✎ &nbsp;Edit this goal</button> : <div className="view-only-message">◉ &nbsp;You can view this goal, not edit it</div>}</article>)}</div></div>;
}

function BadgesPage({ checkedCount }) {
  const next = badges.find((badge) => badge.days > checkedCount)?.days || 1000;
  return <div className="page-wrap"><PageHead eyebrow="Streak milestones" title="Badges"/><section className="badge-banner"><div><span className="eyebrow">Current streak</span><strong>12 <small>days</small></strong></div><div className="badge-next"><div><span>Next: {next}-day badge</span><span>18 days to go</span></div><div className="progress-track"><i style={{ width: `${Math.min(100, 12 / next * 100)}%` }}/></div></div></section><div className="badge-grid">{badges.map((badge) => { const earned = badge.days <= 7; return <article className={`card badge-card ${earned ? 'earned' : 'locked'}`} key={badge.days}><span className="badge-medal">{badge.days}</span><h2>{badge.title}</h2><p>{earned ? `Earned ${badge.days === 3 ? 'Nov 17' : 'Nov 21'}` : `${badge.days - 12} days to go`}</p></article>; })}</div></div>;
}

function ProfilePage({ user, profile, onSave, onLogout }) {
  const [form, setForm] = useState({ name: profile.name || user?.name || 'Salma Khaled', username: profile.username || user?.username || 'salma.k', email: user?.email || 'salma@example.com' });
  const [saved, setSaved] = useState(false);
  function submit(e) { e.preventDefault(); onSave(form); setSaved(true); setTimeout(() => setSaved(false), 2400); }
  return <div className="page-wrap"><header className="profile-head"><span className="avatar avatar-large">{form.name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase()}</span><div><h1>{form.name}</h1><p className="muted">@{form.username} · blooming since November 2026</p></div></header><div className="profile-columns"><form className="card profile-form" onSubmit={submit}><h2>Your details</h2><label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></label><label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}/><small className="field-hint">Unique to you. Friends add you with it.</small></label><label>Email<input type="email" value={form.email} readOnly/></label><button className="button button-primary">{saved ? 'Saved' : 'Save name'}</button></form><section className="card danger-card"><div><h2>Delete account</h2><p>This removes your goals, habits, check-ins, streaks and badges for good. Account deletion isn’t available yet.</p></div><div className="profile-danger-actions"><button className="button button-danger-outline" disabled>Delete my account</button><button className="button button-quiet" onClick={onLogout}>Sign out</button></div></section></div></div>;
}
