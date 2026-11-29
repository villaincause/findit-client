import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Eye } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import ImagePreviewModal from '../components/ImagePreviewModal';

const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [myItems, setMyItems] = useState([]);
  const [receivedClaims, setReceivedClaims] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [updatingItemId, setUpdatingItemId] = useState(null);

  const [previewModal, setPreviewModal] = useState({
    isOpen: false,
    imageUrl: '',
    title: '',
  });

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [itemsRes, receivedRes, myClaimsRes, notifRes] = await Promise.all([
        api.get('/items/my'),
        api.get('/claims/received'),
        api.get('/claims/my'),
        api.get('/notifications'),
      ]);

      setMyItems(itemsRes.data.items || []);
      setReceivedClaims(receivedRes.data.claims || []);
      setMyClaims(myClaimsRes.data.claims || []);
      setNotifications(notifRes.data.notifications || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const socket = io('http://localhost:5000', { withCredentials: true });

    socket.on('notification:new', (payload) => {
      if (payload?.userId === user.id && payload?.notification) {
        setNotifications((prev) => [payload.notification, ...prev]);
        api.get('/claims/received').then((res) => setReceivedClaims(res.data.claims || []));
        api.get('/claims/my').then((res) => setMyClaims(res.data.claims || []));
        api.get('/items/my').then((res) => setMyItems(res.data.items || []));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id]);

  const reportedCount = myItems.length;
  const foundCount = myItems.filter(
    (item) =>
      item.type === 'found' ||
      item.status === 'claimed' ||
      item.status === 'returned' ||
      item.status === 'resolved'
  ).length;
  const matchesCount = receivedClaims.length + myClaims.length;
  const unreadNotifCount = notifications.filter((n) => !n.is_read).length;
  const pendingReceivedClaims = receivedClaims.filter((c) => c.status === 'pending');
  const totalAlertCount = unreadNotifCount + pendingReceivedClaims.length;

  const handleToggleItemResolved = async (item) => {
    setActionError('');
    setUpdatingItemId(item.id);
    const isCurrentlyActive = item.status === 'active' || !item.status;
    const nextStatus = isCurrentlyActive ? 'claimed' : 'active';

    try {
      const res = await api.patch(`/items/${item.id}/status`, { status: nextStatus });
      setMyItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: res.data.item.status } : it))
      );
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to update item status.');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleDeleteItem = async (itemId) => {
    setActionError('');
    try {
      await api.delete(`/items/${itemId}`);
      setMyItems((prev) => prev.filter((it) => it.id !== itemId));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to delete item.');
    }
  };

  const renderStatusPill = (item) => {
    const isResolved =
      item.status === 'claimed' ||
      item.status === 'returned' ||
      item.status === 'resolved';

    if (isResolved) {
      return (
        <span className="inline-block rounded-full bg-[#EFF6FF] px-3.5 py-1 text-sm font-medium text-[#2B7FFF]">
          {item.type === 'lost' ? 'Found' : 'Claimed'}
        </span>
      );
    }

    return (
      <span className="inline-block rounded-full bg-[#DCFCE7] px-3.5 py-1 text-sm font-medium text-[#16A34A]">
        Active
      </span>
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-10 pt-8 sm:pt-10 pb-14 sm:pb-20">
        <div className="flex flex-col lg:flex-row items-start gap-6 sm:gap-8">
          {/* ================================================================
              LEFT PROFILE SIDEBAR CARD
              ================================================================ */}
          <aside className="w-full lg:w-[290px] shrink-0 bg-white rounded-xl border border-gray-200 p-5 sm:p-6">
            <div className="w-20 h-20 rounded-full bg-[#2B7FFF] text-white text-2xl font-bold flex items-center justify-center mx-auto overflow-hidden select-none">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(user?.full_name)
              )}
            </div>

            <div className="text-center mt-4">
              <h2 className="text-xl font-bold text-gray-900 truncate">
                {user?.full_name || 'Student User'}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5 truncate">
                {user?.email}
              </p>
            </div>

            <div className="grid grid-cols-3 text-center my-6 py-1">
              <div>
                <p className="text-lg font-bold text-[#2B7FFF]">{reportedCount}</p>
                <p className="text-sm text-gray-500 mt-0.5">Reported</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#2B7FFF]">{foundCount}</p>
                <p className="text-sm text-gray-500 mt-0.5">Found</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#2B7FFF]">{matchesCount}</p>
                <p className="text-sm text-gray-500 mt-0.5">Matches</p>
              </div>
            </div>

            <nav className="space-y-1.5">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full text-left rounded-lg px-4 py-3 text-base font-medium bg-[#2B7FFF] text-white transition-colors cursor-pointer"
              >
                Reported Items
              </button>

              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="w-full flex items-center justify-between rounded-lg px-4 py-3 text-base font-medium text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <span>Notifications</span>
                {totalAlertCount > 0 && (
                  <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-[#EFF6FF] text-[#2B7FFF]">
                    {totalAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="w-full text-left rounded-lg px-4 py-3 text-base font-medium text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Settings
              </button>
            </nav>
          </aside>

          {/* ================================================================
              RIGHT MAIN CONTENT CARD: YOUR REPORTED ITEMS
              ================================================================ */}
          <section className="flex-1 w-full bg-white rounded-xl border border-gray-200 p-4 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                Your Reported Items
              </h1>
              <Link
                to="/post"
                className="rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-4 py-2 text-sm font-medium text-white transition-colors"
              >
                + Report New Item
              </Link>
            </div>

            {actionError && (
              <div className="mb-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
                {actionError}
              </div>
            )}

            {loading ? (
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-28 bg-gray-100 rounded-xl" />
                ))}
              </div>
            ) : myItems.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-gray-200 rounded-xl">
                <p className="text-lg font-medium text-gray-700">
                  You haven&apos;t reported any items yet.
                </p>
                <p className="text-base text-gray-500 mt-1">
                  Post a lost or found item report to track its status here.
                </p>
                <Link
                  to="/post"
                  className="inline-block mt-5 rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-5 py-2.5 text-base font-medium text-white transition-colors"
                >
                  Report an Item
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myItems.map((item) => {
                  const isResolved =
                    item.status === 'claimed' ||
                    item.status === 'returned' ||
                    item.status === 'resolved';

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-gray-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-gray-300 transition-colors"
                    >
                      {/* Left: Thumbnail (opens modal) + Item Info */}
                      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        {item.image_url ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewModal({
                                isOpen: true,
                                imageUrl: item.image_url,
                                title: item.title,
                              })
                            }
                            className="group relative w-20 h-20 sm:w-28 sm:h-24 bg-[#D1D5DB] rounded-lg overflow-hidden flex items-center justify-center shrink-0 cursor-pointer"
                            title="Preview image"
                          >
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 flex items-center justify-center transition-colors">
                              <Eye className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </span>
                          </button>
                        ) : (
                          <Link
                            to={`/items/${item.id}`}
                            className="w-20 h-20 sm:w-28 sm:h-24 bg-[#D1D5DB] rounded-lg overflow-hidden flex items-center justify-center shrink-0"
                          >
                            <span className="text-sm font-medium text-gray-500 select-none">
                              400 &times; 300
                            </span>
                          </Link>
                        )}

                        <div className="min-w-0">
                          <Link
                            to={`/items/${item.id}`}
                            className="text-lg font-bold text-gray-900 hover:text-[#2B7FFF] transition-colors truncate block"
                          >
                            {item.title}
                          </Link>
                          <p className="text-sm text-gray-500 mt-0.5 truncate">
                            {item.campus_location}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 mt-2.5">
                            <span
                              className={`text-sm font-medium ${
                                item.type === 'lost'
                                  ? 'text-red-500'
                                  : 'text-[#16A34A]'
                              }`}
                            >
                              {item.type === 'lost' ? 'Lost' : 'Found'}
                            </span>

                            {item.pending_claims_count > 0 && (
                              <Link
                                to="/notifications"
                                className="text-xs font-semibold text-[#2B7FFF] bg-[#EFF6FF] hover:bg-blue-100 px-2.5 py-0.5 rounded-full transition-colors"
                              >
                                {item.pending_claims_count} Pending Claim
                                {item.pending_claims_count > 1 ? 's' : ''}
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Date + Status Pill + Quick Actions */}
                      <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100">
                        <span className="text-sm text-gray-500">
                          {item.date_occurred}
                        </span>

                        <div className="flex flex-wrap items-center gap-2 mt-0 sm:mt-2">
                          {renderStatusPill(item)}

                          <button
                            type="button"
                            disabled={updatingItemId === item.id}
                            onClick={() => handleToggleItemResolved(item)}
                            className="rounded-lg border border-gray-200 hover:bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {updatingItemId === item.id
                              ? 'Saving...'
                              : isResolved
                              ? 'Reopen'
                              : item.type === 'lost'
                              ? 'Mark Found'
                              : 'Mark Claimed'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            title="Delete report"
                            className="rounded-lg p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <ImagePreviewModal
        isOpen={previewModal.isOpen}
        imageUrl={previewModal.imageUrl}
        title={previewModal.title}
        onClose={() => setPreviewModal({ isOpen: false, imageUrl: '', title: '' })}
      />

      <Footer />
    </div>
  );
}