import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const fallbackAsset = {
  _id: 'demo-1',
  title: 'DU North Campus College Auditorium',
  category: 'Auditorium',
  description:
    '200-seat institutional auditorium featuring acoustic paneling, stage lighting, 4K projection, and full PA microphone setup. Regularly maintained and ready for conferences, lectures, and cultural events.',
  facilities: ['200 Seats', 'PA System', 'Stage Lighting', '4K Projector'],
  location: {
    address: 'University Enclave, North Campus',
    displayLocation: 'North Campus, Delhi',
  },
  pricing: { amount: 8000, unit: 'day', serviceFee: 500, discount: 400 },
  images: ['/auditorium.jpg'],
  rating: 4.9,
  reviewCount: 128,
  institution: {
    name: 'Bharat Institutional Commons',
    verificationStatus: 'verified',
    rating: 4.9,
    totalRentals: 42,
  },
  owner: {
    name: 'Ramesh Kumar Sharma',
    createdAt: '2021-01-01T00:00:00.000Z',
  },
};

const AssetDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [asset, setAsset] = useState(location.state?.asset || fallbackAsset);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(Boolean(id && /^[0-9a-fA-F]{24}$/.test(id)));

  useEffect(() => {
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) return;
    let ignore = false;
    setLoading(true);
    apiRequest(`/api/assets/${id}`)
      .then((data) => {
        if (ignore || !data?.asset) return;
        setAsset(data.asset);
        setBookedSlots(data.bookedSlots || []);
      })
      .catch(() => {
        // Keep passed state or fallback asset
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => { ignore = true; };
  }, [id]);

  const heroImage = resolveMediaUrl(asset.images?.[0]);
  const isVerified = asset.institution?.verificationStatus === 'verified';
  const ownerName = asset.institution?.name || asset.owner?.name || 'Institutional Provider';
  const priceAmount = asset.pricing?.amount ?? 0;
  const priceUnit = asset.pricing?.unit || 'day';

  return (
    <div className="bg-surface text-on-surface font-body-md min-h-screen">
      <header className="fixed top-0 w-full z-50 bg-[#0A2A6B] pt-safe shadow-[0_4px_20px_rgba(10,42,107,0.1)]">
        <div className="h-16 px-gutter flex items-center gap-md">
          <button className="w-10 h-10 flex items-center justify-center text-white bg-white/10 rounded-full cursor-pointer" onClick={() => navigate(-1)}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h1 className="text-headline-md font-headline-md text-white truncate">Asset Details</h1>
          <div className="ml-auto flex items-center gap-md">
            <button
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-primary flex items-center justify-center border border-white/20 cursor-pointer"
            >
              <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>

      <main className="pt-16 min-h-screen bg-surface pb-safe">
        <div className="flex flex-col w-full relative pb-[88px]">
          {/* Image Gallery */}
          <div className="relative w-full h-72">
            <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url('${heroImage}')` }}></div>
            <div className="absolute bottom-md right-md bg-inverse-surface/80 backdrop-blur-sm text-inverse-on-surface px-sm py-xs rounded-full text-label-md font-label-md flex items-center gap-xs shadow-sm">
              <span className="material-symbols-outlined text-[16px]">photo_library</span>
              1/{Math.max(1, asset.images?.length || 1)}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex flex-col gap-lg px-gutter py-lg">
            {loading && (
              <p className="text-body-sm text-on-surface-variant">Refreshing asset details...</p>
            )}

            {/* Header Details */}
            <div className="flex flex-col gap-xs">
              <div className="flex items-center justify-between mb-xs">
                <span className="bg-surface-container-high text-on-surface px-sm py-xs rounded-full text-label-md font-label-md inline-block">{asset.category}</span>
                {isVerified && (
                  <div className="flex items-center gap-xs bg-secondary/10 text-secondary px-sm py-xs rounded-full">
                    <span className="material-symbols-outlined text-[16px]">verified</span>
                    <span className="text-label-md font-label-md">Verified Asset</span>
                  </div>
                )}
              </div>
              <h2 className="text-headline-lg-mobile font-headline-lg-mobile text-on-surface">{asset.title}</h2>
              <div className="flex items-center gap-sm mt-xs">
                <div className="flex items-center text-primary-container">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="text-label-md font-label-md ml-xs">{asset.rating || 4.8}</span>
                </div>
                <span className="text-on-surface-variant text-body-sm font-body-sm">({asset.reviewCount || 0} reviews)</span>
                <span className="text-on-surface-variant text-body-sm font-body-sm px-xs">•</span>
                <span className="text-on-surface-variant text-body-sm font-body-sm">{asset.availabilityStatus || 'Available Now'}</span>
              </div>
            </div>

            {/* Description & Facilities */}
            <div className="flex flex-col gap-sm">
              <h3 className="text-body-lg font-body-lg text-on-surface font-semibold">About this asset</h3>
              <p className={`text-body-sm font-body-sm text-on-surface-variant leading-relaxed relative ${!expanded ? 'line-clamp-3' : ''}`}>
                {asset.description}
              </p>
              <button
                className="text-primary text-body-sm font-label-md self-start font-semibold cursor-pointer"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? 'Show less' : 'Read more'}
              </button>

              {asset.facilities?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-xs">
                  {asset.facilities.map((fac) => (
                    <span key={fac} className="px-sm py-1 rounded-full bg-surface-container text-body-sm text-on-surface">
                      {fac}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Location Block */}
            <div className="bg-surface-container rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.05)] flex flex-col gap-md">
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-xs">
                  <h3 className="text-body-lg font-body-lg text-on-surface font-semibold">Location</h3>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">
                    {asset.location?.address || asset.location?.displayLocation || 'Institutional Campus'}
                  </p>
                  <p className="text-label-md font-label-md text-primary mt-xs">
                    {asset.location?.displayLocation || asset.location?.city}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined">directions</span>
                </div>
              </div>
            </div>

            {/* Availability */}
            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h3 className="text-body-lg font-body-lg text-on-surface font-semibold">Availability &amp; Booked Windows</h3>
                <span className="text-label-md font-label-md text-primary">
                  {asset.bookingConditions?.operatingHours || '8:00 AM - 8:00 PM'}
                </span>
              </div>

              <div className="flex gap-sm overflow-x-auto pb-sm snap-x hide-scrollbar">
                <div className="min-w-[130px] flex-shrink-0 bg-secondary/10 rounded-lg p-sm snap-start flex flex-col items-center justify-center gap-xs">
                  <span className="text-label-md font-label-md text-secondary uppercase">Status</span>
                  <span className="text-body-md font-headline-md text-secondary text-center">{asset.availabilityStatus || 'Available Now'}</span>
                </div>
                {bookedSlots.map((slot) => (
                  <div key={slot._id} className="min-w-[140px] flex-shrink-0 bg-surface-container-high opacity-80 rounded-lg p-sm snap-start flex flex-col items-center justify-center gap-xs">
                    <span className="text-label-md font-label-md text-on-surface-variant uppercase">
                      {new Date(slot.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </span>
                    <span className="text-body-sm font-headline-md text-on-surface-variant line-through">
                      {new Date(slot.startDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-label-md font-label-md text-on-surface-variant">Booked</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Owner Profile */}
            <div className="bg-surface-container rounded-xl p-md shadow-[0_4px_20px_rgba(10,42,107,0.05)] flex items-center gap-md">
              <div className="relative w-16 h-16 flex-shrink-0">
                <div className="w-full h-full bg-cover bg-center rounded-full shadow-sm" style={{ backgroundImage: "url('/profile.jpg')" }}></div>
                {isVerified && (
                  <div className="absolute bottom-0 right-0 w-5 h-5 bg-secondary text-on-secondary rounded-full flex items-center justify-center border-2 border-surface-container">
                    <span className="material-symbols-outlined text-[12px]">check</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col flex-grow">
                <h3 className="text-body-lg font-body-lg text-on-surface font-semibold">{ownerName}</h3>
                <p className="text-label-md font-label-md text-on-surface-variant">
                  Institutional Provider • {asset.institution?.type || 'Institution'}
                </p>
                <div className="flex items-center gap-xs mt-xs">
                  <span className="material-symbols-outlined text-[16px] text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="text-label-md font-label-md text-on-surface">
                    {asset.institution?.rating || 4.9} ({asset.institution?.totalRentals || 0} rentals)
                  </span>
                </div>
              </div>
              <button
                onClick={async () => {
                  if (!isAuthenticated) {
                    navigate('/auth', { state: { from: `/asset/${id}` } });
                    return;
                  }
                  if (asset._id && /^[0-9a-fA-F]{24}$/.test(asset._id)) {
                    try {
                      const res = await apiRequest('/api/messages/conversations', {
                        method: 'POST',
                        body: { assetId: asset._id },
                      });
                      navigate('/messages', { state: { conversationId: res.conversation.id } });
                      return;
                    } catch {
                      // Fall back to messages inbox if user owns this asset
                    }
                  }
                  navigate('/messages');
                }}
                className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-primary flex-shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined">chat</span>
              </button>
            </div>
          </div>

          {/* Sticky Bottom Bar */}
          <div className="fixed bottom-0 left-0 w-full bg-surface px-gutter py-sm pb-safe shadow-[0_-4px_20px_rgba(10,42,107,0.08)] z-40">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-headline-md font-headline-md text-on-surface font-semibold">₹{Number(priceAmount).toLocaleString('en-IN')}</span>
                <span className="text-label-md font-label-md text-on-surface-variant">per {priceUnit}</span>
              </div>
              <button
                onClick={() =>
                  navigate(`/booking/checkout?assetId=${asset._id || id}`, {
                    state: { asset },
                  })
                }
                className="bg-primary-container text-on-primary shadow-sm rounded-lg px-xl py-sm flex items-center gap-sm active:scale-95 transition-transform cursor-pointer hover:bg-primary transition-colors"
              >
                <span className="text-body-lg font-body-lg font-semibold">Book Now</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default AssetDetail;
