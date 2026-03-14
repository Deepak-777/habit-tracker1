import React, { useEffect, useMemo, useState } from 'react';
import {
  format,
  startOfDay,
  subDays,
  isSameDay,
  startOfWeek,
  startOfMonth
} from 'date-fns';
import { rtdb, ref, onValue, set as rtdbSet, remove, push } from '../firebase';
import { useAuth } from '../context/AuthContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line
} from 'recharts';

const frequencies = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' }
];

// Dashboard page: habit list, CRUD, check-ins, and charts.
const Dashboard = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingHabit, setSavingHabit] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(null);
  const [form, setForm] = useState({
    name: '',
    frequency: 'daily',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    isActive: true
  });

  // Load habits and logs from Realtime Database for this user.
  useEffect(() => {
    if (!user) return;
    setLoading(true);

    // Subscribe to habits in Realtime Database
    const habitsRef = ref(rtdb, `habits/${user.uid}`);
    const unsubscribeHabits = onValue(
      habitsRef,
      snapshot => {
        const val = snapshot.val() || {};
        const list = Object.entries(val).map(([id, data]) => ({
          id,
          ...data
        }));
        setHabits(list);
        setLoading(false);
      },
      error => {
        console.error('Error loading habits', error);
        setLoading(false);
      }
    );

    // Subscribe to logs in Realtime Database
    const logsRef = ref(rtdb, `logs/${user.uid}`);
    const unsubscribeLogs = onValue(
      logsRef,
      snapshot => {
        const val = snapshot.val() || {};
        const list = [];
        Object.entries(val).forEach(([habitId, habitLogs]) => {
          if (!habitLogs) return;
          Object.entries(habitLogs).forEach(([dateKey, data]) => {
            list.push({
              id: `${habitId}_${dateKey}`,
              habitId,
              date: data.date || dateKey,
              completed: data.completed !== false
            });
          });
        });
        setLogs(list);
      },
      error => {
        console.error('Error loading logs', error);
      }
    );

    return () => {
      unsubscribeHabits();
      unsubscribeLogs();
    };
  }, [user]);

  const resetForm = () => {
    setEditingHabit(null);
    setForm({
      name: '',
      frequency: 'daily',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      isActive: true
    });
  };

  const handleSubmitHabit = async e => {
    e.preventDefault();
    if (!user) return;
    setSavingHabit(true);
    try {
      const payload = {
        userId: user.uid,
        name: form.name.trim(),
        frequency: form.frequency,
        startDate: form.startDate,
        isActive: form.isActive,
        createdAt: Date.now()
      };
      if (editingHabit) {
        const habitRef = ref(rtdb, `habits/${user.uid}/${editingHabit.id}`);
        const { createdAt, userId, ...rest } = payload;
        await rtdbSet(habitRef, { createdAt, userId, ...rest });
      } else {
        const habitsRef = ref(rtdb, `habits/${user.uid}`);
        const newRef = push(habitsRef);
        await rtdbSet(newRef, payload);
      }
      resetForm();
    } catch (err) {
      console.error('Error saving habit', err);
    } finally {
      setSavingHabit(false);
    }
  };

  const handleEditHabit = habit => {
    setEditingHabit(habit);
    setForm({
      name: habit.name,
      frequency: habit.frequency,
      startDate: habit.startDate || format(new Date(), 'yyyy-MM-dd'),
      isActive: habit.isActive ?? true
    });
  };

  const handleDeleteHabit = async habit => {
    try {
      const habitRef = ref(rtdb, `habits/${user.uid}/${habit.id}`);
      await remove(habitRef);
      setShowConfirmDelete(null);
    } catch (err) {
      console.error('Delete error', err);
    }
  };

  const toggleCheckIn = async habit => {
    if (!user) return;
    const today = startOfDay(new Date());
    const todayIso = today.toISOString();
    const dateKey = format(today, 'yyyy-MM-dd');

    const existing = logs.find(
      l => l.habitId === habit.id && isSameDay(new Date(l.date), today)
    );

    try {
      if (existing) {
        const logRef = ref(rtdb, `logs/${user.uid}/${habit.id}/${dateKey}`);
        await remove(logRef);
      } else {
        const payload = {
          userId: user.uid,
          habitId: habit.id,
          date: todayIso,
          completed: true
        };
        const logRef = ref(rtdb, `logs/${user.uid}/${habit.id}/${dateKey}`);
        await rtdbSet(logRef, payload);
      }
    } catch (err) {
      console.error('Toggle check-in error', err);
    }
  };

  const isHabitCompletedToday = habit => {
    const today = startOfDay(new Date());
    return logs.some(
      l => l.habitId === habit.id && isSameDay(new Date(l.date), today)
    );
  };

  // Aggregate weekly and monthly data for charts.
  const { weeklyData, monthlyData, stats } = useMemo(() => {
    const today = startOfDay(new Date());
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const monthStart = startOfMonth(today);

    const perHabitLogs = habits.reduce((acc, habit) => {
      acc[habit.id] = logs.filter(l => l.habitId === habit.id);
      return acc;
    }, {});

    const weeklyMap = {};
    const monthlyMap = {};
    let bestHabit = null;
    let bestCompletion = 0;

    habits.forEach(habit => {
      const hLogs = perHabitLogs[habit.id] || [];
      const totalDays = 7;
      let completedCount = 0;

      for (let i = 0; i < 7; i++) {
        const day = subDays(weekStart, -i);
        const label = format(day, 'EEE');
        const done = hLogs.some(l => isSameDay(new Date(l.date), day));
        if (done) completedCount++;
        weeklyMap[label] = (weeklyMap[label] || 0) + (done ? 1 : 0);
      }

      const habitCompletion = (completedCount / totalDays) * 100;
      if (habitCompletion > bestCompletion) {
        bestCompletion = habitCompletion;
        bestHabit = habit;
      }

      hLogs
        .filter(l => new Date(l.date) >= monthStart)
        .forEach(l => {
          const d = new Date(l.date);
          const label = format(d, 'd');
          monthlyMap[label] = (monthlyMap[label] || 0) + 1;
        });
    });

    const weeklyDataArr = Object.keys(weeklyMap).map(label => ({
      day: label,
      completed: weeklyMap[label]
    }));
    const monthlyDataArr = Object.keys(monthlyMap).map(label => ({
      day: label,
      completed: monthlyMap[label]
    }));

    const totalPossible = habits.length * 7 || 1;
    const totalCompleted = weeklyDataArr.reduce(
      (sum, d) => sum + d.completed,
      0
    );
    const completionPercentage = Math.round(
      (totalCompleted / totalPossible) * 100
    );

    const currentStreak = habits.reduce((maxStreak, habit) => {
      const hLogs = perHabitLogs[habit.id] || [];
      let streak = 0;
      for (let i = 0; i < 30; i++) {
        const day = subDays(today, i);
        const done = hLogs.some(l => isSameDay(new Date(l.date), day));
        if (done) streak++;
        else break;
      }
      return Math.max(maxStreak, streak);
    }, 0);

    return {
      weeklyData: weeklyDataArr,
      monthlyData: monthlyDataArr,
      stats: {
        completionPercentage,
        streak: currentStreak,
        bestHabitName: bestHabit?.name || 'Keep going!'
      }
    };
  }, [habits, logs]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">
            Good {format(new Date(), 'eeee')}, {user?.displayName || 'friend'} 👋
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Stay consistent by checking in your habits every day.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="glass-card flex items-center gap-3 px-4 py-3">
            <div className="h-8 w-8 rounded-full bg-brand-500/20 ring-2 ring-brand-500/40" />
            <div className="text-xs">
              <p className="text-slate-400">Best streak</p>
              <p className="text-sm font-semibold text-slate-100">
                {stats.streak} day{stats.streak === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="glass-card hidden items-center gap-3 px-4 py-3 sm:flex">
            <div className="h-8 w-8 rounded-full bg-emerald-500/20 ring-2 ring-emerald-500/40" />
            <div className="text-xs">
              <p className="text-slate-400">Weekly completion</p>
              <p className="text-sm font-semibold text-slate-100">
                {stats.completionPercentage}%
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="glass-card lg:col-span-1">
          <div className="border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-100">
              {editingHabit ? 'Edit habit' : 'Add new habit'}
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Define the routines you want to track.
            </p>
          </div>
          <form
            onSubmit={handleSubmitHabit}
            className="space-y-4 px-4 py-4 text-xs"
          >
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Habit name
              </label>
              <input
                className="input"
                placeholder="e.g. Morning run, Read 10 pages"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Frequency
                </label>
                <select
                  className="input"
                  value={form.frequency}
                  onChange={e =>
                    setForm(f => ({ ...f, frequency: e.target.value }))
                  }
                >
                  {frequencies.map(f => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Start date
                </label>
                <input
                  type="date"
                  className="input"
                  value={form.startDate}
                  onChange={e =>
                    setForm(f => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  className="h-3 w-3 rounded border-slate-600 bg-slate-900 text-brand-500"
                  checked={form.isActive}
                  onChange={e =>
                    setForm(f => ({ ...f, isActive: e.target.checked }))
                  }
                />
                Active habit
              </label>
              {editingHabit && (
                <button
                  type="button"
                  className="text-[11px] text-slate-400 hover:text-slate-200"
                  onClick={resetForm}
                >
                  Cancel edit
                </button>
              )}
            </div>
            <button
              type="submit"
              className="btn-primary w-full text-xs"
              disabled={savingHabit}
            >
              {savingHabit
                ? editingHabit
                  ? 'Saving...'
                  : 'Adding...'
                : editingHabit
                ? 'Save changes'
                : 'Add habit'}
            </button>
          </form>
        </div>

        <div className="glass-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Today&apos;s habits
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Tap a checkbox to mark today as complete.
              </p>
            </div>
          </div>
          <div className="max-h-[360px] divide-y divide-slate-800 overflow-y-auto text-xs">
            {loading ? (
              <div className="px-4 py-4 text-slate-400">Loading habits...</div>
            ) : habits.length === 0 ? (
              <div className="px-4 py-4 text-slate-400">
                No habits yet. Create your first habit to get started.
              </div>
            ) : (
              habits.map(habit => {
                const completedToday = isHabitCompletedToday(habit);
                return (
                  <div
                    key={habit.id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleCheckIn(habit)}
                        className={`flex h-6 w-6 items-center justify-center rounded-md border text-xs transition ${
                          completedToday
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-600 bg-slate-900 text-slate-400 hover:border-emerald-500/60 hover:text-emerald-200'
                        }`}
                      >
                        {completedToday ? '✓' : ''}
                      </button>
                      <div>
                        <p className="text-sm font-medium text-slate-100">
                          {habit.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {habit.frequency === 'daily'
                            ? 'Every day'
                            : 'A few times per week'}
                          {habit.isActive === false && (
                            <span className="ml-2 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                              Inactive
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditHabit(habit)}
                        className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setShowConfirmDelete(habit)}
                        className="rounded-lg border border-red-500/70 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/10"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="glass-card">
          <div className="border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Weekly overview
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Completed habits across the current week.
            </p>
          </div>
          <div className="h-56 px-2 py-3">
            {weeklyData.length === 0 ? (
              <p className="px-2 text-xs text-slate-400">
                You&apos;ll see data here after checking in for a few days.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="day" stroke="#9ca3af" />
                  <YAxis allowDecimals={false} stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#1f2937',
                      borderRadius: 12,
                      fontSize: 12
                    }}
                    labelStyle={{ color: '#e5e7eb' }}
                  />
                  <Bar dataKey="completed" fill="#4ade80" radius={6} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="glass-card">
          <div className="border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Monthly trend
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Total completed check-ins this month.
            </p>
          </div>
          <div className="h-56 px-2 py-3">
            {monthlyData.length === 0 ? (
              <p className="px-2 text-xs text-slate-400">
                After a few weeks of check-ins, you&apos;ll see your monthly
                patterns here.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="day" stroke="#9ca3af" />
                  <YAxis allowDecimals={false} stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#020617',
                      borderColor: '#1f2937',
                      borderRadius: 12,
                      fontSize: 12
                    }}
                    labelStyle={{ color: '#e5e7eb' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    stroke="#60a5fa"
                    strokeWidth={2}
                    dot={{ r: 3, strokeWidth: 1 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="glass-card px-4 py-4 text-xs">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">
            Completion rate
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-100">
            {stats.completionPercentage}%
          </p>
          <p className="mt-2 text-[11px] text-slate-400">
            Aim for at least 80% weekly completion to build strong habits.
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-brand-500 to-fuchsia-500 transition-all"
              style={{ width: `${Math.min(stats.completionPercentage, 100)}%` }}
            />
          </div>
        </div>
        <div className="glass-card px-4 py-4 text-xs">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">
            Longest streak
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-100">
            {stats.streak} day{stats.streak === 1 ? '' : 's'}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">
            Keep stringing days together; consistency beats intensity.
          </p>
        </div>
        <div className="glass-card px-4 py-4 text-xs">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">
            Best habit
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-100">
            {stats.bestHabitName}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">
            This is the habit you complete most reliably. Double down on what&apos;s working.
          </p>
        </div>
      </section>

      {showConfirmDelete && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4">
          <div className="glass-card w-full max-w-sm px-5 py-4 text-xs">
            <h3 className="text-sm font-semibold text-slate-100">
              Delete habit
            </h3>
            <p className="mt-2 text-slate-400">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-100">
                {showConfirmDelete.name}
              </span>
              ? This will not remove existing check-in history.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => setShowConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                className="btn-primary bg-red-500 hover:bg-red-600"
                onClick={() => handleDeleteHabit(showConfirmDelete)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

