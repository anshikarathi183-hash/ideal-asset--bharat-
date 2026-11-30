import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const navigate = useNavigate();
  const { user, institution, isAuthenticated, logout, refreshUser } = useAuth();
  const [stats, setStats] = useState({ totalBookings: 0, pendingCount: 0, approvedCount: 0 });
  const [instStats, setInstStats] = useState({ totalAssets: 0 });
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    setEditName(user?.name || '');
    setEditPhone(user?.phone || '');

    apiRequest('/api/dashboard/user')
      .then((data) => {
        if (data?.stats) setStats(data.stats);
      })
      .catch(() => { });

    if (user?.role === 'institution') {
      apiRequest('/api/dashboard/institution')
        .then((data) => {
          if (data?.stats) setInstStats(data.stats);
        })
        .catch(() => { });
    }
  }, [isAuthenticated, user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: { name: editName.trim(), phone: editPhone.trim() || undefined },
      });
      await refreshUser();
      setEditing(false);
      setMessage('Profile updated.');
    } catch (err) {
      setMessage(err.message || 'Could not update profile.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const menuItems = [
    { icon: 'dashboard', label: 'Owner / Institution Dashboard', path: '/dashboard' },
    { icon: 'person', label: 'Edit Profile', onClick: () => setEditing(!editing) },
    { icon: 'calendar_today', label: 'My Bookings', path: '/bookings' },
    { icon: 'chat_bubble', label: 'Messages', path: '/messages' },
  ];

  return (
    <main className="pt-16 pb-24 min-h-screen bg-surface">
      <div className="flex flex-col w-full pb-xl">
        {/* Profile Header */}
        <div className="flex flex-col items-center px-container-margin gap-sm">
          <div className="relative mt-md">
            <img alt="User Profile" className="w-24 h-24 rounded-full object-cover shadow-[0_8px_24px_rgba(10,42,107,0.15)] ring-4 ring-surface" src={user?.avatar || '/profile.jpg'} />
            <button
              onClick={() => isAuthenticated ? setEditing(!editing) : navigate('/auth')}
              className="absolute bottom-0 right-0 w-8 h-8 bg-primary-container text-on-primary-container rounded-full flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
            </button>
          </div>
          <div className="flex flex-col items-center gap-xs text-center mt-sm">
            <div className="flex items-center gap-xs">
              <h1 className="text-headline-md font-headline-md text-on-surface">
                {user?.name || 'Guest User'}
              </h1>
              {user?.verified && (
                <span className="material-symbols-outlined text-secondary bg-secondary-container/50 rounded-full text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }} title="Verified Identity">verified</span>
              )}
            </div>
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              {isAuthenticated
                ? `${institution ? institution.name : user?.email || user?.phone} • ${user?.role?.toUpperCase()}`
                : 'Sign in to sync bookings and institution assets'}
            </p>
          </div>
        </div>

        {message && (
          <div className="px-container-margin mt-md">
            <div className="bg-surface-container px-md py-sm rounded-xl text-body-sm text-on-surface">{message}</div>
          </div>
        )}

        {editing && isAuthenticated && (
          <div className="px-container-margin mt-md">
            <form onSubmit={handleSaveProfile} className="bg-surface-container-lowest rounded-xl p-md shadow-sm flex flex-col gap-sm">
              <h2 className="text-body-md font-semibold text-on-surface">Edit Profile</h2>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Full Name"
                className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
              />
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Phone Number"
                className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
              />
              <div className="flex gap-sm">
                <button type="submit" className="bg-primary text-on-primary px-md py-xs rounded-lg text-label-md font-semibold cursor-pointer">
                  Save
                </button>
                <button type="button" onClick={() => setEditing(false)} className="bg-surface-variant px-md py-xs rounded-lg text-label-md cursor-pointer">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Stats Grid */}
        <div className="px-container-margin mt-lg">
          <div className="grid grid-cols-2 gap-md">
            <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.06)] flex flex-col items-center justify-center gap-xs relative overflow-hidden group">
              <div className="absolute -top-6 -right-6 w-16 h-16 bg-primary/5 rounded-full"></div>
              <span className="text-display-lg font-display-lg text-primary font-bold">
                {user?.role === 'institution' ? instStats.totalAssets : stats.pendingCount}
              </span>
              <span className="text-label-md font-label-md text-on-surface-variant uppercase tracking-wider text-center">
                {user?.role === 'institution' ? 'Assets Listed' : 'Pending Requests'}
              </span>
            </div>
            <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.06)] flex flex-col items-center justify-center gap-xs relative overflow-hidden group">
              <div className="absolute -top-6 -right-6 w-16 h-16 bg-secondary/5 rounded-full"></div>
              <span className="text-display-lg font-display-lg text-secondary font-bold">{stats.totalBookings}</span>
              <span className="text-label-md font-label-md text-on-surface-variant uppercase tracking-wider text-center">Bookings Made</span>
            </div>
          </div>
        </div>

        {/* Menu List */}
        <div className="px-container-margin mt-lg mb-xl">
          <div className="bg-surface-container-lowest rounded-xl shadow-[0_4px_20px_rgba(10,42,107,0.04)] overflow-hidden flex flex-col menu-container">
            {menuItems.map((item, idx) => (
              <React.Fragment key={idx}>
                <button
                  onClick={() => item.path ? navigate(item.path) : item.onClick()}
                  className="menu-item flex items-center justify-between p-md bg-transparent hover:bg-surface-container-low transition-colors w-full text-left relative overflow-hidden cursor-pointer"
                >
                  <div className="flex items-center gap-md relative z-10">
                    <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-tertiary-container">
                      <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                    </div>
                    <span className="text-body-md font-body-md text-on-surface font-semibold">{item.label}</span>
                  </div>
                  <div className="flex items-center relative z-10">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">chevron_right</span>
                  </div>
                </button>
                <div className="h-[1px] w-[calc(100%-32px)] bg-surface-variant mx-auto opacity-50"></div>
              </React.Fragment>
            ))}

            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="menu-item flex items-center justify-between p-md bg-transparent hover:bg-error-container/20 transition-colors w-full text-left relative overflow-hidden cursor-pointer"
              >
                <div className="flex items-center gap-md relative z-10">
                  <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center text-error">
                    <span className="material-symbols-outlined text-[20px]">logout</span>
                  </div>
                  <span className="text-body-md font-body-md text-error font-semibold">Log Out</span>
                </div>
              </button>
            ) : (
              <button
                onClick={() => navigate('/auth')}
                className="menu-item flex items-center justify-between p-md bg-transparent hover:bg-surface-container-low transition-colors w-full text-left relative overflow-hidden cursor-pointer"
              >
                <div className="flex items-center gap-md relative z-10">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[20px]">login</span>
                  </div>
                  <span className="text-body-md font-body-md text-primary font-semibold">Log In / Sign Up</span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default Profile;
