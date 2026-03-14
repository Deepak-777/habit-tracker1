import React, { useEffect, useState } from 'react';
import {
  auth,
  updateEmail,
  updatePassword,
  rtdb,
  ref,
  onValue,
  set as rtdbSet,
  rtdbUpdate
} from '../firebase';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from 'firebase/auth';

// Profile page backed by Firebase Auth and Realtime Database.
const Profile = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [dailyGoal, setDailyGoal] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const profileRef = ref(rtdb, `profiles/${user.uid}`);
    const unsubscribe = onValue(
      profileRef,
      snapshot => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          setDisplayName(data.displayName || user.displayName || '');
          setEmail(data.email || user.email || '');
          setBio(data.bio || '');
          setDailyGoal(data.dailyGoal || '');
        } else {
          setDisplayName(user.displayName || '');
          setEmail(user.email || '');
        }
        setInitialLoading(false);
      },
      () => {
        setInitialLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const handleUpdate = async e => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setStatus('');
    setError('');
    const profileRef = ref(rtdb, `profiles/${user.uid}`);

    try {
      if (email && email !== user.email) {
        await updateEmail(auth.currentUser, email);
      }
      if (password) {
        await updatePassword(auth.currentUser, password);
      }
      if (displayName && displayName !== user.displayName) {
        await updateProfile(auth.currentUser, { displayName });
      }

      const payload = {
        displayName: displayName || user.displayName || '',
        email: email || user.email || '',
        bio,
        dailyGoal,
        updatedAt: Date.now()
      };

      await rtdbUpdate(profileRef, payload).catch(async () => {
        await rtdbSet(profileRef, payload);
      });

      setStatus('Profile updated successfully.');
      setPassword('');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center">
        <div className="glass-card px-4 py-3 text-xs text-slate-300">
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <header>
        <h1 className="text-xl font-semibold text-slate-100">Profile</h1>
        <p className="mt-1 text-xs text-slate-400">
          Manage your account details and habit goals.
        </p>
      </header>

      <div className="glass-card px-5 py-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-lg font-semibold text-slate-950">
            {(displayName || email || 'H')[0].toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100">
              {displayName || 'HabitFlow user'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Your profile is synced with Firebase Realtime Database.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleUpdate}
        className="glass-card space-y-4 px-5 py-4 text-xs"
      >
        <h2 className="text-sm font-semibold text-slate-100">
          Account details
        </h2>

        {status && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            {status}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-300">
              Display name
            </label>
            <input
              type="text"
              className="input"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="How should we call you?"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-300">
              Email
            </label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-300">
            New password
          </label>
          <input
            type="password"
            className="input"
            placeholder="Leave blank to keep current"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Use at least 6 characters. You may be asked to re-login after
            changes.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-300">
            Short bio
          </label>
          <textarea
            className="input min-h-[72px] resize-none"
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Tell us something about your habit journey."
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-300">
            Daily habit goal
          </label>
          <input
            className="input"
            value={dailyGoal}
            onChange={e => setDailyGoal(e.target.value)}
            placeholder="e.g. Complete 3 habits per day"
          />
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
};

export default Profile;

