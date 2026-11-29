import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Bell,
  RefreshCw,
  Check,
  X,
  Eye,
} from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import ImagePreviewModal from '../components/ImagePreviewModal';

const FILTER_TABS = [
  { id: 'all', label: 'All Notifications' },
  { id: 'unread', label: 'Unread' },
  { id: 'matches', label: 'Matches' },
  { id: 'claims', label: 'Claims' },
];

const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const now = new Date();
  const past = new Date(dateString);
  const diffSeconds = Math.max(1, Math.floor((now - past) / 1000));

  if (diffSeconds < 60) return 'Just now';
  const diffMins = Math.floor(diffSeconds / 60);
  if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  return past.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const classifyNotification = (notif) => {
  const msg = (notif.message || '').toLowerCase();
  if (msg.includes('match')) {
    return { category: 'matches', title: 'Potential Match Found', icon: 'match' };
  }
  if (msg.includes('approved')) {
    return { category: 'claims', title: 'Claim Approved', icon: 'claim' };
  }
  if (msg.includes('declined') || msg.includes('rejected')) {
    return { category: 'claims', title: 'Claim Update', icon: 'claim' };
  }
  if (msg.includes('claim')) {
    return { category: 'claims', title: 'Item Claim Request', icon: 'claim' };
  }
  if (msg.includes('verified') || msg.includes('published')) {
    return { category: 'status', title: 'Report Verified', icon: 'none' };
  }
  return { category: 'status', title: 'Status Update', icon: 'status' };
};

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeFilter, setActiveFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [receivedClaims, setReceivedClaims] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reviewNotes, setReviewNotes] = useState({});
  const [processingClaimId, setProcessingClaimId] = useState(null);
  const [previewModal, setPreviewModal] = useState({
    isOpen: false,
    imageUrl: '',
    title: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [notifRes, receivedRes, myClaimsRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/claims/received'),
        api.get('/claims/my'),
      ]);

      setNotifications(notifRes.data.notifications || []);
      setReceivedClaims(receivedRes.data.claims || []);
      setMyClaims(myClaimsRes.data.claims || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const socket = io('http://localhost:5000', { withCredentials: true });

    socket.on('notification:new', (payload) => {
      if (payload?.userId === user.id && payload?.notification) {
        setNotifications((prev) => [payload.notification, ...prev]);
        api.get('/claims/received').then((res) => setReceivedClaims(res.data.claims || []));
        api.get('/claims/my').then((res) => setMyClaims(res.data.claims || []));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore silent failure
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
      } catch {
        // Ignore
      }
    }

    if (notif.link && notif.link !== '/dashboard' && notif.link !== '/notifications') {
      navigate(notif.link);
    }
  };

  const handleClaimDecision = async (claimId, status) => {
    setProcessingClaimId(claimId);
    try {
      await api.patch(`/claims/${claimId}/status`, {
        status,
        reviewer_notes: reviewNotes[claimId] || '',
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to update claim:', err);
    } finally {
      setProcessingClaimId(null);
    }
  };

  const filteredNotifications = notifications.filter((notif) => {
    const meta = classifyNotification(notif);
    if (activeFilter === 'unread') return !notif.is_read;
    if (activeFilter === 'matches') return meta.category === 'matches';
    if (activeFilter === 'claims') return meta.category === 'claims';
    return true;
  });

  const pendingClaimsToReview = receivedClaims.filter((c) => c.status === 'pending');

  const renderIcon = (iconType) => {
    if (iconType === 'match') {
      return <CheckCircle2 className="w-5 h-5 text-gray-800 shrink-0 mt-0.5" />;
    }
    if (iconType === 'claim') {
      return <Bell className="w-5 h-5 text-gray-800 shrink-0 mt-0.5" />;
    }
    if (iconType === 'status') {
      return <RefreshCw className="w-5 h-5 text-gray-800 shrink-0 mt-0.5" />;
    }
    return <span className="w-5 shrink-0" />;
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
      <main className="w-full max-w-[820px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-14 sm:pb-20">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-7">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Notifications
            </h1>
            <p className="text-sm sm:text-base text-gray-500 mt-1.5">
              Stay updated with your lost and found items
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-sm font-medium text-gray-500 hover:text-[#2B7FFF] transition-colors self-start sm:self-auto cursor-pointer"
          >
            Mark all as read
          </button>
        </div>

        {/* Filter Bar Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-3.5 mb-6 flex flex-wrap items-center gap-2">
          {FILTER_TABS.map((tab) => {
            const isSelected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#2B7FFF] text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Pending Claim Reviews */}
        {(activeFilter === 'all' || activeFilter === 'claims') &&
          pendingClaimsToReview.length > 0 && (
            <div className="space-y-4 mb-6">
              {pendingClaimsToReview.map((claim) => (
                <div
                  key={`pending-claim-${claim.id}`}
                  className="bg-white rounded-xl border border-gray-200 border-l-4 border-l-[#2B7FFF] p-5 sm:p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <Bell className="w-5 h-5 text-gray-800 shrink-0 mt-0.5" />
                      <div>
                        <h2 className="text-base font-bold text-gray-900">
                          Ownership Verification Required
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-medium text-gray-800">
                            {claim.claimant_name}
                          </span>{' '}
                          ({claim.claimant_email}) submitted a claim for{' '}
                          <Link
                            to={`/items/${claim.item_id}`}
                            className="text-[#2B7FFF] font-medium hover:underline"
                          >
                            {claim.item_title}
                          </Link>
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 shrink-0 pl-8 sm:pl-0">
                      {formatTimeAgo(claim.created_at)}
                    </span>
                  </div>

                  <div className="mt-3.5 sm:ml-9 rounded-lg bg-[#F9FAFB] border border-gray-200 p-3.5 text-sm text-gray-700 whitespace-pre-line">
                    {claim.private_proof}
                  </div>

                  {claim.proof_image_url && (
                    <div className="mt-3 sm:ml-9">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewModal({
                            isOpen: true,
                            imageUrl: claim.proof_image_url,
                            title: `Proof of Ownership — ${claim.item_title}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100 px-3.5 py-1.5 text-sm font-medium text-[#2B7FFF] transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View Proof Image</span>
                      </button>
                    </div>
                  )}

                  <div className="mt-4 sm:ml-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={reviewNotes[claim.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({
                          ...prev,
                          [claim.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional pickup instructions or note..."
                      className="flex-1 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 sm:flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingClaimId === claim.id}
                        onClick={() => handleClaimDecision(claim.id, 'approved')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-green-700 px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingClaimId === claim.id}
                        onClick={() => handleClaimDecision(claim.id, 'rejected')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        {/* Notification Cards Feed */}
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 bg-white rounded-xl border border-gray-200" />
            ))}
          </div>
        ) : filteredNotifications.length === 0 &&
          !(activeFilter === 'claims' && (pendingClaimsToReview.length > 0 || myClaims.length > 0)) ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Bell className="w-8 h-8 text-gray-400 mx-auto mb-2.5" />
            <p className="text-base font-semibold text-gray-800">
              No notifications in this category
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Updates on your reported items, matches, and claim verifications will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notif) => {
              const meta = classifyNotification(notif);
              const isUnread = !notif.is_read;

              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`bg-white rounded-xl border border-gray-200 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 transition-colors cursor-pointer hover:border-gray-300 ${
                    isUnread ? 'border-l-4 border-l-[#2B7FFF]' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                    {renderIcon(meta.icon)}
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-gray-900">
                        {meta.title}
                      </h2>
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-gray-400 shrink-0 pl-8 sm:pl-0 sm:pt-0.5">
                    {formatTimeAgo(notif.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Submitted Claims Summary on Claims Filter */}
        {activeFilter === 'claims' && myClaims.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              Claims You Submitted
            </h2>
            <div className="space-y-3">
              {myClaims.map((claim) => (
                <div
                  key={`my-claim-${claim.id}`}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <Link
                      to={`/items/${claim.item_id}`}
                      className="text-base font-bold text-gray-900 hover:text-[#2B7FFF]"
                    >
                      {claim.item_title}
                    </Link>
                    <p className="text-sm text-gray-500">
                      Finder: {claim.reporter_name} &bull; {claim.campus_location}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        claim.status === 'approved'
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : claim.status === 'rejected'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-[#FEF3C7] text-[#D97706]'
                      }`}
                    >
                      {claim.status}
                    </span>
                    <Link
                      to={`/items/${claim.item_id}`}
                      className="text-sm font-medium text-[#2B7FFF] hover:underline"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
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