import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'notifications' | 'account'

  // Profile Settings State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ type: '', text: '' });

  // Notification Preferences State
  const [notifPrefs, setNotifPrefs] = useState({
    claim_alerts: true,
    item_updates: true,
    email_notifications: true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsStatus, setPrefsStatus] = useState({ type: '', text: '' });

  // Account Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState({ type: '', text: '' });

  const applyUserFields = (profile) => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setEmail(profile.email || '');
    setPhone(profile.phone || '');
    setAvatarPreview(profile.avatar_url || null);
    if (profile.notification_prefs) {
      setNotifPrefs({
        claim_alerts: profile.notification_prefs.claim_alerts ?? true,
        item_updates: profile.notification_prefs.item_updates ?? true,
        email_notifications: profile.notification_prefs.email_notifications ?? true,
      });
    }
  };

  useEffect(() => {
    if (user) {
      applyUserFields(user);
    }
  }, [user]);

  useEffect(() => {
    let mounted = true;
    const loadLatestProfile = async () => {
      try {
        const res = await api.get('/auth/me');
        if (mounted && res.data?.user) {
          applyUserFields(res.data.user);
          if (setUser) {
            setUser(res.data.user);
          }
        }
      } catch {
        // Fallback to existing AuthContext user state
      }
    };
    loadLatestProfile();
    return () => {
      mounted = false;
    };
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileStatus({ type: '', text: '' });
    setSavingProfile(true);

    try {
      const formData = new FormData();
      formData.append('full_name', fullName);
      formData.append('email', email);
      formData.append('phone', phone);
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const res = await api.patch('/auth/profile', formData);
      const updatedUser = res.data.user;
      applyUserFields(updatedUser);
      if (setUser) {
        setUser(updatedUser);
      }
      setAvatarFile(null);
      setProfileStatus({ type: 'success', text: 'Profile settings saved.' });
    } catch (err) {
      setProfileStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save profile settings.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setPrefsStatus({ type: '', text: '' });
    setSavingPrefs(true);

    try {
      const res = await api.patch('/auth/profile', {
        notification_prefs: notifPrefs,
      });
      const updatedUser = res.data.user;
      applyUserFields(updatedUser);
      if (setUser) {
        setUser(updatedUser);
      }
      setPrefsStatus({ type: 'success', text: 'Notification preferences updated.' });
    } catch (err) {
      setPrefsStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update preferences.',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: '', text: '' });

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api.patch('/auth/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        text: res.data.message || 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-10 pt-8 sm:pt-10 pb-14 sm:pb-20">
        {/* Page Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Settings
          </h1>
          <p className="text-sm sm:text-base text-gray-500 mt-1.5">
            Manage your account preferences and settings
          </p>
        </div>

        <div className="flex flex-col md:flex-row items-start gap-5 sm:gap-7">
          {/* ================================================================
              LEFT NAVIGATION SIDEBAR CARD
              ================================================================ */}
          <aside className="w-full md:w-[230px] shrink-0 bg-white rounded-xl border border-gray-200 p-2 sm:p-3">
            <nav className="grid grid-cols-3 md:grid-cols-1 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`w-full text-center md:text-left rounded-lg px-2 md:px-4 py-2 md:py-2.5 text-sm md:text-base font-medium transition-colors cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[#2B7FFF] text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                Profile
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className={`w-full text-center md:text-left rounded-lg px-2 md:px-4 py-2 md:py-2.5 text-sm md:text-base font-medium transition-colors cursor-pointer ${
                  activeTab === 'notifications'
                    ? 'bg-[#2B7FFF] text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                Notifications
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('account')}
                className={`w-full text-center md:text-left rounded-lg px-2 md:px-4 py-2 md:py-2.5 text-sm md:text-base font-medium transition-colors cursor-pointer ${
                  activeTab === 'account'
                    ? 'bg-[#2B7FFF] text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                Account
              </button>
            </nav>
          </aside>

          {/* ================================================================
              RIGHT CONTENT CARD
              ================================================================ */}
          <section className="flex-1 w-full bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
            {/* TAB 1: PROFILE SETTINGS */}
            {activeTab === 'profile' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">
                  Profile Settings
                </h2>

                {profileStatus.text && (
                  <div
                    className={`mb-5 p-3.5 rounded-lg text-sm border ${
                      profileStatus.type === 'success'
                        ? 'bg-[#DCFCE7]/60 border-green-200 text-[#16A34A]'
                        : 'bg-red-50 border-red-200 text-red-600'
                    }`}
                  >
                    {profileStatus.text}
                  </div>
                )}

                {/* Avatar + Change Photo Button */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-full bg-[#2B7FFF] text-white text-xl font-bold flex items-center justify-center overflow-hidden shrink-0 select-none">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt={fullName || 'Profile'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitials(fullName || user?.full_name)
                    )}
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 transition-colors cursor-pointer"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>

                {/* Profile Form */}
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-6 py-2.5 text-base font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingProfile ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: NOTIFICATION SETTINGS */}
            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  Notification Preferences
                </h2>
                <p className="text-sm text-gray-500 mb-6">
                  Choose which alerts you receive for your lost and found item reports.
                </p>

                {prefsStatus.text && (
                  <div
                    className={`mb-5 p-3.5 rounded-lg text-sm border ${
                      prefsStatus.type === 'success'
                        ? 'bg-[#DCFCE7]/60 border-green-200 text-[#16A34A]'
                        : 'bg-red-50 border-red-200 text-red-600'
                    }`}
                  >
                    {prefsStatus.text}
                  </div>
                )}

                <form onSubmit={handleSaveNotifications} className="space-y-4">
                  <label className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 cursor-pointer hover:bg-gray-50/60">
                    <div>
                      <p className="text-base font-medium text-gray-900">
                        Claim &amp; Verification Alerts
                      </p>
                      <p className="text-sm text-gray-500">
                        Get notified when someone submits a claim or approves your proof.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs.claim_alerts}
                      onChange={(e) =>
                        setNotifPrefs((prev) => ({
                          ...prev,
                          claim_alerts: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 accent-[#2B7FFF] rounded cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 cursor-pointer hover:bg-gray-50/60">
                    <div>
                      <p className="text-base font-medium text-gray-900">
                        Reported Item Status Updates
                      </p>
                      <p className="text-sm text-gray-500">
                        Receive updates when activity occurs on items you reported.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs.item_updates}
                      onChange={(e) =>
                        setNotifPrefs((prev) => ({
                          ...prev,
                          item_updates: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 accent-[#2B7FFF] rounded cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 cursor-pointer hover:bg-gray-50/60">
                    <div>
                      <p className="text-base font-medium text-gray-900">
                        Email Summaries
                      </p>
                      <p className="text-sm text-gray-500">
                        Send important recovery notifications to your campus email.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPrefs.email_notifications}
                      onChange={(e) =>
                        setNotifPrefs((prev) => ({
                          ...prev,
                          email_notifications: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 accent-[#2B7FFF] rounded cursor-pointer"
                    />
                  </label>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingPrefs}
                      className="rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-6 py-2.5 text-base font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingPrefs ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: ACCOUNT SECURITY */}
            {activeTab === 'account' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">
                  Account Security
                </h2>
                <p className="text-sm text-gray-500 mb-6">
                  Update your password or manage your active session.
                </p>

                {passwordStatus.text && (
                  <div
                    className={`mb-5 p-3.5 rounded-lg text-sm border ${
                      passwordStatus.type === 'success'
                        ? 'bg-[#DCFCE7]/60 border-green-200 text-[#16A34A]'
                        : 'bg-red-50 border-red-200 text-red-600'
                    }`}
                  >
                    {passwordStatus.text}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="w-full sm:w-auto rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-6 py-2.5 text-base font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingPassword ? 'Updating...' : 'Update Password'}
                    </button>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 px-4 py-2.5 text-base font-medium text-red-600 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}