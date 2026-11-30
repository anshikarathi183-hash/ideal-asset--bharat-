import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatDateInput(offsetDays) {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return date.toISOString().split('T')[0];
}

const BookingCheckout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const assetId = searchParams.get('assetId') || location.state?.asset?._id;
  const [asset, setAsset] = useState(location.state?.asset || null);
  const [pickupDate, setPickupDate] = useState(formatDateInput(1));
  const [pickupTime, setPickupTime] = useState('09:00');
  const [returnDate, setReturnDate] = useState(formatDateInput(2));
  const [returnTime, setReturnTime] = useState('17:00');
  const [purpose, setPurpose] = useState('');
  const [attendees, setAttendees] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (asset || !assetId || !/^[0-9a-fA-F]{24}$/.test(assetId)) return;
    apiRequest(`/api/assets/${assetId}`)
      .then((data) => {
        if (data?.asset) setAsset(data.asset);
      })
      .catch(() => { });
  }, [asset, assetId]);

  const unitRate = asset?.pricing?.amount ?? 1800;
  const unit = asset?.pricing?.unit === 'day' ? 'day' : 'hour';
  const serviceFee = asset?.pricing?.serviceFee ?? 0;
  const discount = asset?.pricing?.discount ?? 0;

  const { startIso, endIso, durationCount, subtotal, total } = useMemo(() => {
    const start = new Date(`${pickupDate}T${pickupTime}:00`);
    const end = new Date(`${returnDate}T${returnTime}:00`);
    const valid = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start;
    const unitMs = unit === 'day' ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
    const count = valid ? Math.max(1, Math.ceil((end.getTime() - start.getTime()) / unitMs)) : 1;
    const sub = unitRate * count;
    const tot = Math.max(0, sub + serviceFee - discount);
    return {
      startIso: valid ? start.toISOString() : null,
      endIso: valid ? end.toISOString() : null,
      durationCount: count,
      subtotal: sub,
      total: tot,
    };
  }, [pickupDate, pickupTime, returnDate, returnTime, unit, unitRate, serviceFee, discount]);

  const handleConfirm = async () => {
    setError('');

    if (!startIso || !endIso) {
      setError('Return date and time must be after pickup date and time.');
      return;
    }

    if (!isAuthenticated) {
      navigate('/auth', {
        state: {
          from: `${location.pathname}${location.search}`,
          asset,
        },
      });
      return;
    }

    if (!asset?._id) {
      setError('Please select a valid listed asset from Explore before confirming a booking.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/bookings', {
        method: 'POST',
        body: {
          assetId: asset._id,
          startDate: startIso,
          endDate: endIso,
          purpose: purpose.trim(),
          attendees: Number(attendees) || 1,
        },
      });
      navigate('/booking/confirmation', { state: { booking: data.booking } });
    } catch (err) {
      setError(err.message || 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface font-body-md min-h-screen">
      {/* Custom Checkout Header */}
      <header className="fixed top-0 w-full z-50 bg-[#0A2A6B] pt-safe shadow-[0_4px_20px_rgba(10,42,107,0.1)]">
        <div className="h-16 px-gutter flex items-center gap-md">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center text-white bg-white/10 rounded-full cursor-pointer hover:bg-white/20 transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="text-headline-md font-headline-md text-white truncate">Booking Workflow</h1>
          <div className="ml-auto flex items-center gap-md">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
              <img src="/profile.jpg" className="w-full h-full object-cover" alt="Profile" />
            </div>
          </div>
        </div>
      </header>

      <main className="pt-16 min-h-screen bg-surface pb-safe">
        <div className="flex flex-col w-full px-container-margin gap-md pb-xl">
          {/* Asset Summary Card */}
          <div className="mt-base bg-surface-container-low rounded-xl p-md flex gap-sm shadow-[0_4px_20px_rgba(10,42,107,0.1)] relative">
            <div className="w-24 h-24 rounded-lg bg-surface-variant overflow-hidden shrink-0 relative shadow-sm">
              <img
                className="w-full h-full object-cover"
                alt={asset?.title || 'Selected Asset'}
                src={resolveMediaUrl(asset?.images?.[0])}
              />
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <h2 className="text-headline-lg-mobile font-headline-lg-mobile text-on-surface line-clamp-2 leading-tight">
                  {asset?.title || 'Select an Institutional Asset'}
                </h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant mt-xs flex items-center gap-xs">
                  <span className="material-symbols-outlined text-[16px] text-tertiary">location_on</span>
                  {asset?.location?.displayLocation || asset?.location?.city || 'Institutional Campus'}
                </p>
              </div>
              <div className="flex items-center gap-xs mt-sm">
                <span className="bg-secondary/10 text-on-secondary-container px-2 py-1 rounded-md text-label-md font-label-md">
                  {asset?.availabilityStatus || 'Available Now'}
                </span>
                <span className="text-label-md font-label-md text-on-surface-variant">
                  {asset?.rating || 4.8} ★
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-body-sm px-md py-sm rounded-xl">
              {error}
            </div>
          )}

          {/* Date & Time Picker */}
          <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.1)]">
            <h3 className="text-body-lg font-body-lg text-on-surface font-semibold mb-sm">Booking Schedule</h3>
            <div className="grid grid-cols-2 gap-sm">
              <div className="relative group">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">calendar_month</span>
                </div>
                <input
                  className="w-full bg-surface-container-low text-on-surface text-body-md font-body-md py-sm pl-10 pr-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                  id="start-date"
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                />
                <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-label-md font-label-md text-outline" htmlFor="start-date">Start Date</label>
              </div>

              <div className="relative group">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">schedule</span>
                </div>
                <select
                  className="w-full bg-surface-container-low text-on-surface text-body-md font-body-md py-sm pl-10 pr-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-sm appearance-none"
                  id="start-time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                >
                  <option value="08:00">08:00 AM</option>
                  <option value="09:00">09:00 AM</option>
                  <option value="10:00">10:00 AM</option>
                  <option value="11:00">11:00 AM</option>
                  <option value="14:00">02:00 PM</option>
                </select>
                <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-label-md font-label-md text-outline" htmlFor="start-time">Start Time</label>
              </div>

              <div className="relative group mt-sm">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">calendar_month</span>
                </div>
                <input
                  className="w-full bg-surface-container-low text-on-surface text-body-md font-body-md py-sm pl-10 pr-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                  id="end-date"
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
                <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-label-md font-label-md text-outline" htmlFor="end-date">End Date</label>
              </div>

              <div className="relative group mt-sm">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline">schedule</span>
                </div>
                <select
                  className="w-full bg-surface-container-low text-on-surface text-body-md font-body-md py-sm pl-10 pr-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-sm appearance-none"
                  id="end-time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                >
                  <option value="12:00">12:00 PM</option>
                  <option value="15:00">03:00 PM</option>
                  <option value="17:00">05:00 PM</option>
                  <option value="18:00">06:00 PM</option>
                  <option value="19:00">07:00 PM</option>
                </select>
                <label className="absolute -top-2 left-3 bg-surface-container-lowest px-1 text-label-md font-label-md text-outline" htmlFor="end-time">End Time</label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm mt-md">
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Purpose of booking (optional)"
                className="w-full bg-surface-container-low text-on-surface text-body-sm py-sm px-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <input
                type="number"
                min={1}
                value={attendees}
                onChange={(e) => setAttendees(e.target.value)}
                placeholder="Expected attendees"
                className="w-full bg-surface-container-low text-on-surface text-body-sm py-sm px-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="mt-md bg-secondary-container/30 rounded-lg p-sm flex items-start gap-sm">
              <span className="material-symbols-outlined text-secondary text-[20px] mt-0.5 shrink-0">info</span>
              <p className="text-body-sm font-body-sm text-on-surface-variant">
                Operating hours: {asset?.bookingConditions?.operatingHours || '8:00 AM - 8:00 PM'}.
              </p>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.1)]">
            <h3 className="text-body-lg font-body-lg text-on-surface font-semibold mb-sm">Payment Summary</h3>
            <div className="flex flex-col gap-sm text-body-md font-body-md text-on-surface-variant">
              <div className="flex justify-between items-center">
                <span>₹{unitRate} x {durationCount} {unit}{durationCount > 1 ? 's' : ''}</span>
                <span>₹{subtotal}</span>
              </div>
              {serviceFee > 0 && (
                <div className="flex justify-between items-center">
                  <span>Service Fee</span>
                  <span>₹{serviceFee}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between items-center text-secondary">
                  <span className="flex items-center gap-xs">
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    Institutional Discount
                  </span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <hr className="border-t border-outline-variant/30 my-xs" />
              <div className="flex justify-between items-center text-headline-md font-headline-md text-on-surface mt-xs font-semibold">
                <span>Total (INR)</span>
                <span>₹{total}</span>
              </div>
            </div>
          </div>

          {/* Trust & Confirm */}
          <div className="mt-sm flex flex-col gap-md">
            <div className="flex items-start gap-sm text-body-sm font-body-sm text-on-surface-variant px-xs">
              <span className="material-symbols-outlined text-[18px] text-outline mt-0.5 shrink-0">lock</span>
              <p>Requests are verified by the host institution before confirmation.</p>
            </div>

            <button
              onClick={handleConfirm}
              disabled={submitting}
              className="w-full bg-[#0A2A6B] disabled:opacity-60 text-white py-4 rounded-xl text-headline-md font-headline-md shadow-[0_4px_12px_rgba(10,42,107,0.3)] flex items-center justify-center gap-sm active:scale-[0.98] hover:bg-[#082256] transition-all relative overflow-hidden group cursor-pointer"
            >
              <span className="relative z-10 font-semibold">
                {submitting ? 'Submitting Request...' : `Confirm Booking - ₹${total}`}
              </span>
              <span className="material-symbols-outlined relative z-10">arrow_forward</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BookingCheckout;
