import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_LABELS = {
  pending: 'Pending Approval',
  approved: 'Confirmed',
  ongoing: 'Ongoing',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

const STATUS_TO_TAB = {
  pending: 'upcoming',
  approved: 'upcoming',
  ongoing: 'ongoing',
  completed: 'completed',
  cancelled: 'cancelled',
  rejected: 'cancelled',
};

function formatSlot(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function mapApiBooking(booking) {
  return {
    id: booking._id,
    bookingCode: booking.bookingCode,
    title: booking.asset?.title || 'Institutional Asset',
    status: STATUS_LABELS[booking.status] || booking.status,
    rawStatus: booking.status,
    img: resolveMediaUrl(booking.asset?.images?.[0]),
    location: booking.asset?.location?.displayLocation || booking.asset?.location?.city || 'India',
    pickup: formatSlot(booking.startDate),
    returnTime: formatSlot(booking.endDate),
    tab: STATUS_TO_TAB[booking.status] || 'upcoming',
    totalAmount: booking.pricingSnapshot?.totalAmount,
  };
}

const Bookings = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadBookings = async () => {
    if (!isAuthenticated) {
      setBookings([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/bookings/my');
      setBookings((data.bookings || []).map(mapApiBooking));
    } catch (err) {
      setError(err.message || 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [isAuthenticated]);

  const handleCancel = async (bookingId) => {
    try {
      await apiRequest(`/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        body: { reason: 'Cancelled by user' },
      });
      loadBookings();
    } catch (err) {
      setError(err.message || 'Unable to cancel booking.');
    }
  };

  const filteredBookings = bookings.filter(b => b.tab === activeTab);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-secondary/90 text-white';
      case 'Pending Approval':
        return 'bg-primary/90 text-white';
      case 'Completed':
        return 'bg-tertiary/90 text-white';
      case 'Cancelled':
      case 'Rejected':
        return 'bg-error/90 text-white';
      default:
        return 'bg-secondary-container text-on-secondary-container';
    }
  };

  const getStatusDotColor = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'bg-secondary-fixed';
      case 'Pending Approval':
        return 'bg-primary-fixed';
      case 'Completed':
        return 'bg-tertiary-fixed';
      case 'Cancelled':
      case 'Rejected':
        return 'bg-error-container';
      default:
        return 'bg-white';
    }
  };

  return (
    <main className="pt-16 min-h-screen bg-surface">
      <div className="flex flex-col w-full bg-surface min-h-[calc(100vh-64px)] pb-24">
        {/* Header Section */}
        <div className="px-container-margin py-lg bg-surface-container-low rounded-b-[24px] shadow-[0_4px_20px_rgba(10,42,107,0.05)]">
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface mb-xs">My Bookings</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Manage your upcoming and past reservations.</p>

          {/* Tabs */}
          <div className="flex gap-sm mt-lg overflow-x-auto pb-sm no-scrollbar hide-scrollbar snap-x">
            {[
              { id: 'upcoming', label: 'Upcoming', count: bookings.filter(b => b.tab === 'upcoming').length },
              { id: 'ongoing', label: 'Ongoing', count: bookings.filter(b => b.tab === 'ongoing').length },
              { id: 'completed', label: 'Completed', count: bookings.filter(b => b.tab === 'completed').length },
              { id: 'cancelled', label: 'Cancelled', count: bookings.filter(b => b.tab === 'cancelled').length },
            ].map(tab => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`snap-start flex-none px-md py-sm rounded-full font-label-md text-label-md transition-all cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary shadow-md shadow-primary/20'
                      : 'bg-surface text-on-surface-variant border border-outline-variant/30 hover:bg-surface-variant'
                  }`}
                >
                  {tab.label} {tab.count > 0 && `(${tab.count})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex flex-col gap-md p-container-margin mt-sm">
          {!isAuthenticated ? (
            <div className="bg-surface-container-lowest rounded-xl p-lg text-center shadow-sm flex flex-col items-center gap-sm">
              <span className="material-symbols-outlined text-[40px] text-primary">lock</span>
              <p className="font-body-md text-on-surface">Sign in to view and track your booking requests.</p>
              <button
                onClick={() => navigate('/auth', { state: { from: '/bookings' } })}
                className="bg-primary text-on-primary px-lg py-sm rounded-full font-semibold text-label-md cursor-pointer"
              >
                Log In / Sign Up
              </button>
            </div>
          ) : loading ? (
            <p className="text-center text-body-md text-on-surface-variant py-8">Loading bookings...</p>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 text-body-sm px-md py-sm rounded-xl">
              {error}
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[48px] opacity-40 mb-2">calendar_today</span>
              <p className="font-body-md">No bookings in this category.</p>
              <button
                onClick={() => navigate('/explore')}
                className="mt-sm text-primary font-semibold text-label-md cursor-pointer"
              >
                Explore Institutional Assets →
              </button>
            </div>
          ) : (
            filteredBookings.map(booking => (
              <div
                key={booking.id}
                className="bg-surface-container-lowest rounded-[16px] shadow-[0_4px_20px_rgba(10,42,107,0.08)] overflow-hidden relative group"
              >
                <div className={`absolute top-sm right-sm z-10 px-sm py-xs rounded-full flex items-center gap-xs shadow-sm ${getStatusColor(booking.status)}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(booking.status)} animate-pulse`}></span>
                  <span className="font-label-md text-label-md text-white">{booking.status}</span>
                </div>

                <div className="flex flex-col">
                  <div className="w-full h-32 relative">
                    <img className="w-full h-full object-cover" alt={booking.title} src={booking.img} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                  </div>

                  <div className="p-md flex flex-col gap-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-headline-md text-[18px] leading-[24px] text-on-surface mb-xs font-semibold">
                          {booking.title}
                        </h3>
                        <div className="flex items-center gap-xs text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px]">location_on</span>
                          <span className="font-body-sm text-body-sm">{booking.location}</span>
                        </div>
                      </div>
                      {booking.totalAmount !== undefined && (
                        <span className="font-headline-md text-primary font-semibold">₹{booking.totalAmount}</span>
                      )}
                    </div>

                    <div className="flex gap-md bg-surface-container-low p-sm rounded-[12px] mt-xs">
                      <div className="flex flex-col flex-1">
                        <span className="font-label-md text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">Start</span>
                        <span className="font-body-sm text-body-sm text-on-surface font-semibold">{booking.pickup}</span>
                      </div>
                      <div className="w-px bg-outline-variant/30"></div>
                      <div className="flex flex-col flex-1">
                        <span className="font-label-md text-[10px] text-on-surface-variant uppercase tracking-wider mb-0.5">End</span>
                        <span className="font-body-sm text-body-sm text-on-surface font-semibold">{booking.returnTime}</span>
                      </div>
                    </div>

                    <div className="flex gap-sm mt-sm">
                      <button
                        onClick={async () => {
                          try {
                            const res = await apiRequest('/api/messages/conversations', {
                              method: 'POST',
                              body: { bookingId: booking.id },
                            });
                            navigate('/messages', { state: { conversationId: res.conversation.id } });
                          } catch {
                            navigate('/messages');
                          }
                        }}
                        className="flex-1 bg-surface-variant text-on-surface font-label-md text-label-md py-sm rounded-lg flex items-center justify-center gap-xs transition-colors hover:bg-surface-container-highest cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">chat_bubble</span>
                        Message Owner
                      </button>
                      {['pending', 'approved'].includes(booking.rawStatus) && (
                        <button
                          onClick={() => handleCancel(booking.id)}
                          className="px-md bg-red-50 text-red-700 font-label-md text-label-md py-sm rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
};

export default Bookings;
