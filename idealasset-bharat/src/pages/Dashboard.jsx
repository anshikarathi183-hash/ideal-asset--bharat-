import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ASSET_CATEGORIES = [
  'Classroom',
  'Library',
  'Science Lab',
  'Auditorium',
  'Sports Ground',
  'Community Hall',
  'Conference Hall',
  'Workspace',
  'Generators',
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, institution, isAuthenticated, registerInstitution } = useAuth();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Institution registration form (for logged-in users upgrading to host)
  const [instForm, setInstForm] = useState({ name: '', type: 'College', city: '', description: '' });

  // Add asset form
  const [assetForm, setAssetForm] = useState({
    title: '',
    category: 'Classroom',
    description: '',
    city: 'Gurgaon',
    area: '',
    amount: '500',
    unit: 'hour',
    facilities: 'Wi-Fi, Projector',
    imageFile: null,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = async () => {
    if (!isAuthenticated || user?.role !== 'institution' || !institution) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/dashboard/institution');
      setDashboardData(data);
    } catch (err) {
      setError(err.message || 'Unable to load institution dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [isAuthenticated, user?.role, institution?._id]);

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    setError('');
    if (!instForm.name.trim() || !instForm.city.trim()) {
      setError('Please enter institution name and city.');
      return;
    }
    setSubmitting(true);
    try {
      await registerInstitution({
        name: instForm.name.trim(),
        type: instForm.type,
        email: user.email || `${user.id}@institution.local`,
        city: instForm.city.trim(),
        description: instForm.description.trim(),
      });
    } catch (err) {
      setError(err.message || 'Could not register institution.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAsset = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', assetForm.title.trim());
      formData.append('category', assetForm.category);
      formData.append('description', assetForm.description.trim());
      formData.append('city', assetForm.city.trim());
      formData.append('area', assetForm.area.trim());
      formData.append('amount', assetForm.amount);
      formData.append('unit', assetForm.unit);
      formData.append('facilities', assetForm.facilities);
      if (assetForm.imageFile) {
        formData.append('images', assetForm.imageFile);
      }

      await apiRequest('/api/assets', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      setShowAddForm(false);
      setAssetForm({
        title: '',
        category: 'Classroom',
        description: '',
        city: 'Gurgaon',
        area: '',
        amount: '500',
        unit: 'hour',
        facilities: 'Wi-Fi, Projector',
        imageFile: null,
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to add asset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookingDecision = async (bookingId, action) => {
    try {
      await apiRequest(`/api/bookings/${bookingId}/${action}`, {
        method: 'PATCH',
        body: {},
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message || `Failed to ${action} booking.`);
    }
  };

  const handleToggleAssetStatus = async (asset) => {
    const nextStatus = asset.availabilityStatus === 'Available Now' ? 'Maintenance' : 'Available Now';
    try {
      await apiRequest(`/api/assets/${asset._id}/availability`, {
        method: 'PATCH',
        body: { availabilityStatus: nextStatus },
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not update asset availability.');
    }
  };

  const handleDeleteAsset = async (assetId) => {
    try {
      await apiRequest(`/api/assets/${assetId}`, { method: 'DELETE' });
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not delete asset.');
    }
  };

  const stats = dashboardData?.stats || {
    totalEarnings: 0,
    pendingCount: 0,
    approvedCount: 0,
    totalAssets: 0,
  };
  const assets = dashboardData?.assets || [];
  const incomingRequests = dashboardData?.incomingRequests || [];

  return (
    <main className="pt-16 min-h-screen bg-surface">
      <div className="flex flex-col w-full gap-stack-lg p-margin-mobile pb-24 max-w-4xl mx-auto">

        {/* Welcome & Summary Hero */}
        <section className="flex flex-col gap-stack-md mt-sm">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface font-bold">
                {institution ? institution.name : `Welcome${user?.name ? `, ${user.name}` : ''}!`}
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {institution
                  ? `Verification: ${institution.verificationStatus} • Manage assets and booking requests`
                  : 'Institution & Asset Management Portal'}
              </p>
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-xs px-sm py-xs bg-surface-container rounded-full text-label-md font-semibold text-primary cursor-pointer hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Profile
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-body-sm px-md py-sm rounded-xl">
              {error}
            </div>
          )}

          {!isAuthenticated ? (
            <div className="bg-surface-container-lowest rounded-xl p-lg text-center shadow-sm flex flex-col items-center gap-sm">
              <p className="font-body-md text-on-surface">Sign in with an Institution account to list assets and approve bookings.</p>
              <button
                onClick={() => navigate('/auth', { state: { from: '/dashboard' } })}
                className="bg-primary text-on-primary px-lg py-sm rounded-full font-semibold text-label-md cursor-pointer"
              >
                Log In / Register Institution
              </button>
            </div>
          ) : user?.role !== 'institution' || !institution ? (
            <form onSubmit={handleCreateInstitution} className="bg-surface-container-lowest rounded-xl p-md shadow-sm flex flex-col gap-sm">
              <h2 className="font-headline-sm text-on-surface font-semibold">Register Your Institution Profile</h2>
              <p className="text-body-sm text-on-surface-variant">Create an institution profile to list classrooms, labs, halls, and sports facilities.</p>
              <input
                type="text"
                placeholder="Institution Name (e.g., Central Science Academy)"
                value={instForm.name}
                onChange={(e) => setInstForm({ ...instForm, name: e.target.value })}
                className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-sm">
                <select
                  value={instForm.type}
                  onChange={(e) => setInstForm({ ...instForm, type: e.target.value })}
                  className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                >
                  <option>School</option>
                  <option>College</option>
                  <option>University</option>
                  <option>Library</option>
                  <option>Sports Complex</option>
                  <option>Community Center</option>
                  <option>Research Lab</option>
                  <option>Other</option>
                </select>
                <input
                  type="text"
                  placeholder="City (e.g., Gurgaon)"
                  value={instForm.city}
                  onChange={(e) => setInstForm({ ...instForm, city: e.target.value })}
                  className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                />
              </div>
              <textarea
                placeholder="Short description of your campus facilities"
                value={instForm.description}
                onChange={(e) => setInstForm({ ...instForm, description: e.target.value })}
                className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                rows={2}
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#2e7d32] text-white py-sm rounded-lg font-semibold text-label-md cursor-pointer"
              >
                {submitting ? 'Creating Institution...' : 'Create Institution Profile'}
              </button>
            </form>
          ) : (
            <>
              {/* Earnings Bento Grid */}
              <div className="grid grid-cols-2 gap-stack-sm mt-sm">
                <div className="col-span-2 rounded-xl bg-primary-container text-on-primary p-stack-md flex flex-col justify-between relative overflow-hidden min-h-[140px] shadow-sm">
                  <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
                  <div className="relative z-10 flex justify-between items-start">
                    <div className="flex flex-col gap-1">
                      <span className="font-label-md text-label-md text-white/80 uppercase tracking-wider">Total Earnings</span>
                      <span className="font-display font-bold text-3xl text-white">₹{Number(stats.totalEarnings || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm text-white">
                      <span className="material-symbols-outlined text-[24px]">account_balance_wallet</span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center gap-2 mt-auto text-white">
                    <span className="material-symbols-outlined text-[16px] text-primary-fixed">inventory_2</span>
                    <span className="font-label-md text-label-md">{stats.totalAssets} Listed Assets</span>
                  </div>
                </div>
                <div className="rounded-xl bg-surface-container p-stack-md flex flex-col justify-between shadow-sm h-32">
                  <span className="material-symbols-outlined text-secondary text-[24px] mb-2">pending_actions</span>
                  <div>
                    <span className="font-headline-md text-headline-md text-on-surface font-semibold block text-xl">{stats.pendingCount}</span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">Pending Requests</span>
                  </div>
                </div>
                <div className="rounded-xl bg-surface-container p-stack-md flex flex-col justify-between shadow-sm h-32">
                  <span className="material-symbols-outlined text-tertiary text-[24px] mb-2">check_circle</span>
                  <div>
                    <span className="font-headline-md text-headline-md text-on-surface font-semibold block text-xl">{stats.approvedCount}</span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">Approved Bookings</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <section className="mt-sm">
                <div className="flex gap-stack-sm overflow-x-auto pb-stack-sm snap-x hide-scrollbar">
                  <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="flex-shrink-0 snap-start flex flex-col items-center gap-2 p-stack-sm rounded-lg bg-surface-container-low min-w-[96px] shadow-sm hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-primary bg-primary/10">
                      <span className="material-symbols-outlined">{showAddForm ? 'close' : 'add'}</span>
                    </div>
                    <span className="font-label-md text-label-md text-on-surface font-semibold">
                      {showAddForm ? 'Cancel' : 'Add Asset'}
                    </span>
                  </button>
                  <button
                    onClick={() => loadDashboard()}
                    className="flex-shrink-0 snap-start flex flex-col items-center gap-2 p-stack-sm rounded-lg bg-surface-container-low min-w-[96px] shadow-sm hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-secondary bg-secondary/10">
                      <span className="material-symbols-outlined">refresh</span>
                    </div>
                    <span className="font-label-md text-label-md text-on-surface font-semibold">Refresh</span>
                  </button>
                </div>
              </section>

              {/* Add Asset Form */}
              {showAddForm && (
                <form onSubmit={handleAddAsset} className="bg-surface-container-lowest rounded-xl p-md shadow-sm flex flex-col gap-sm">
                  <h2 className="font-headline-sm text-on-surface font-semibold">Add New Institutional Asset</h2>
                  <input
                    type="text"
                    required
                    placeholder="Asset Title (e.g., Main Science Lab)"
                    value={assetForm.title}
                    onChange={(e) => setAssetForm({ ...assetForm, title: e.target.value })}
                    className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                  />
                  <div className="grid grid-cols-2 gap-sm">
                    <select
                      value={assetForm.category}
                      onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })}
                      className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                    >
                      {ASSET_CATEGORIES.map((cat) => (
                        <option key={cat}>{cat}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={assetForm.city}
                      onChange={(e) => setAssetForm({ ...assetForm, city: e.target.value })}
                      className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-sm">
                    <input
                      type="text"
                      placeholder="Area / Sector"
                      value={assetForm.area}
                      onChange={(e) => setAssetForm({ ...assetForm, area: e.target.value })}
                      className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="Price (INR)"
                      value={assetForm.amount}
                      onChange={(e) => setAssetForm({ ...assetForm, amount: e.target.value })}
                      className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                    />
                    <select
                      value={assetForm.unit}
                      onChange={(e) => setAssetForm({ ...assetForm, unit: e.target.value })}
                      className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                    >
                      <option value="hour">per hour</option>
                      <option value="day">per day</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Facilities (comma-separated: Wi-Fi, Projector, AC)"
                    value={assetForm.facilities}
                    onChange={(e) => setAssetForm({ ...assetForm, facilities: e.target.value })}
                    className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Description & usage guidelines"
                    value={assetForm.description}
                    onChange={(e) => setAssetForm({ ...assetForm, description: e.target.value })}
                    className="bg-surface-container-low px-sm py-sm rounded-lg text-body-sm outline-none"
                  />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setAssetForm({ ...assetForm, imageFile: e.target.files?.[0] || null })}
                    className="text-body-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-primary text-on-primary py-sm rounded-lg font-semibold text-label-md cursor-pointer"
                  >
                    {submitting ? 'Publishing...' : 'Publish Asset'}
                  </button>
                </form>
              )}

              {/* Incoming Booking Requests */}
              <section className="flex flex-col gap-stack-sm mt-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  Incoming Booking Requests ({incomingRequests.length})
                </h2>
                {loading ? (
                  <p className="text-body-sm text-on-surface-variant">Loading requests...</p>
                ) : incomingRequests.length === 0 ? (
                  <p className="text-body-sm text-on-surface-variant">No pending requests right now.</p>
                ) : (
                  <div className="flex flex-col gap-stack-sm">
                    {incomingRequests.map((reqItem) => (
                      <div key={reqItem._id} className="bg-surface-container rounded-xl p-stack-md flex flex-col gap-stack-sm shadow-sm">
                        <div className="flex justify-between items-start gap-sm">
                          <div>
                            <h3 className="font-body-md text-on-surface font-semibold">{reqItem.asset?.title}</h3>
                            <p className="font-body-sm text-on-surface-variant">
                              Requested by {reqItem.user?.name || 'User'} • {new Date(reqItem.startDate).toLocaleString('en-IN')}
                            </p>
                          </div>
                          <span className="font-label-md font-bold text-on-surface">
                            ₹{reqItem.pricingSnapshot?.totalAmount || 0}
                          </span>
                        </div>
                        <div className="flex gap-sm">
                          <button
                            onClick={() => handleBookingDecision(reqItem._id, 'approve')}
                            className="flex-1 bg-[#2e7d32] text-white py-xs rounded-lg text-label-md font-semibold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleBookingDecision(reqItem._id, 'reject')}
                            className="flex-1 bg-red-50 text-red-700 py-xs rounded-lg text-label-md font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* My Assets Overview */}
              <section className="flex flex-col gap-stack-sm mt-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  My Assets ({assets.length})
                </h2>
                <div className="flex flex-col gap-stack-md">
                  {assets.map(asset => (
                    <div
                      key={asset._id}
                      className="flex gap-stack-md items-center bg-surface-container-lowest p-stack-sm rounded-xl shadow-sm relative overflow-hidden"
                    >
                      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 relative shadow-inner">
                        <img className="w-full h-full object-cover" alt={asset.title} src={resolveMediaUrl(asset.images?.[0])} />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0 py-1 justify-between">
                        <div>
                          <h3 className="font-body-lg text-body-md text-on-surface font-semibold truncate leading-tight mb-1">{asset.title}</h3>
                          <p className="font-body-sm text-[12px] text-on-surface-variant truncate">
                            {asset.location?.displayLocation || asset.location?.city} • ₹{asset.pricing?.amount}/{asset.pricing?.unit}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <span className="px-2 py-0.5 bg-surface-variant text-on-surface-variant font-label-md text-[10px] rounded uppercase font-bold">
                            {asset.category}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleAssetStatus(asset)}
                              className="text-[11px] font-semibold text-primary cursor-pointer"
                            >
                              {asset.availabilityStatus}
                            </button>
                            <button
                              onClick={() => handleDeleteAsset(asset._id)}
                              className="text-[11px] font-semibold text-red-600 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </section>

      </div>
    </main>
  );
};

export default Dashboard;
