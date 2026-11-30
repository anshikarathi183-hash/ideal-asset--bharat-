import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';

const fallbackAssets = [
  {
    id: 4,
    title: 'Rajendra Nagar Conference Hall',
    price: 4500,
    unit: 'day',
    distance: '2.5 km away',
    location: 'Sector 10, Gurgaon',
    rating: 4.6,
    image: '/conference-hall.jpg',
    status: 'Available Now',
    statusColor: 'secondary',
    verified: true,
    category: 'Spaces',
  },
  {
    id: 5,
    title: 'DU North Campus College Auditorium',
    price: 8000,
    unit: 'day',
    distance: '3.1 km away',
    location: 'Sector 36, Gurgaon',
    rating: 4.8,
    image: '/auditorium.jpg',
    status: 'Available Now',
    statusColor: 'secondary',
    verified: true,
    category: 'Spaces',
  },
  {
    id: 6,
    title: 'CBSE Model School Classroom',
    price: 400,
    unit: 'hour',
    distance: '1.8 km away',
    location: 'Sector 45, Gurgaon',
    rating: 4.5,
    image: '/classroom.jpg',
    status: 'Available Tomorrow',
    statusColor: 'primary',
    verified: true,
    category: 'Spaces',
  },
  {
    id: 7,
    title: 'Delhi Urban Public Library Hall',
    price: 600,
    unit: 'hour',
    distance: '0.9 km away',
    location: 'Sector 14, Gurgaon',
    rating: 4.7,
    image: '/library.jpg',
    status: 'Available Now',
    statusColor: 'secondary',
    verified: false,
    category: 'Spaces',
  },
  {
    id: 10,
    title: 'AID Delhi Science Lab',
    price: 500,
    unit: 'hour',
    distance: '2.3 km away',
    location: 'Sohna Road, Gurgaon',
    rating: 4.9,
    image: '/science-lab.jpg',
    status: 'Available Now',
    statusColor: 'secondary',
    verified: true,
    category: 'Spaces',
  },
  {
    id: 11,
    title: 'Ideal Sports Ground',
    price: 800,
    unit: 'hour',
    distance: '1.5 km away',
    location: 'MG Road, Gurgaon',
    rating: 4.6,
    image: '/sports-ground.jpg',
    status: 'Available Now',
    statusColor: 'secondary',
    verified: true,
    category: 'Spaces',
  },
];

const categories = ['All', 'Spaces', 'Classrooms', 'Libraries', 'Science Labs', 'Auditoriums', 'Sports Grounds', 'Community Halls', 'Generators'];

function mapApiAsset(asset) {
  const status = asset.availabilityStatus || 'Available Now';
  return {
    id: asset._id,
    _id: asset._id,
    raw: asset,
    title: asset.title,
    price: asset.pricing?.amount ?? 0,
    unit: asset.pricing?.unit || 'hour',
    distance: asset.location?.area || 'Nearby',
    location: asset.location?.displayLocation || asset.location?.city || 'India',
    rating: asset.rating || 4.7,
    image: resolveMediaUrl(asset.images?.[0]),
    status,
    statusColor: status === 'Available Now' ? 'secondary' : 'primary',
    verified: asset.institution?.verificationStatus === 'verified',
    category: asset.category,
  };
}

const Explore = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '');
  const [assets, setAssets] = useState(fallbackAssets);
  const [loading, setLoading] = useState(true);
  const [usingLiveApi, setUsingLiveApi] = useState(false);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory && selectedCategory !== 'All') params.set('category', selectedCategory);
    if (cityFilter.trim()) params.set('city', cityFilter.trim());

    setLoading(true);
    apiRequest(`/api/assets?${params.toString()}`)
      .then((data) => {
        if (ignore) return;
        setAssets((data.assets || []).map(mapApiAsset));
        setUsingLiveApi(true);
      })
      .catch(() => {
        if (ignore) return;
        setUsingLiveApi(false);
        setAssets(fallbackAssets);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => { ignore = true; };
  }, [searchQuery, selectedCategory, cityFilter]);

  const filteredAssets = usingLiveApi
    ? assets
    : assets.filter(asset => {
        const matchesSearch =
          asset.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          asset.location.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory =
          selectedCategory === 'All' ||
          asset.category === selectedCategory ||
          selectedCategory === 'Spaces';
        return matchesSearch && matchesCategory;
      });

  return (
    <main className="pt-16 pb-24 min-h-screen bg-surface">
      <div className="flex flex-col w-full relative h-full">

        {/* Sticky Search & Filter Header */}
        <div className="sticky top-16 z-40 bg-surface/90 backdrop-blur-md px-container-margin py-sm shadow-sm flex flex-col gap-sm">
          <div className="relative w-full">
            <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
            <input
              className="w-full pl-xl pr-sm py-sm rounded-full bg-surface-container text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container transition-all"
              placeholder="Search classrooms, labs, auditoriums..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {(searchQuery || cityFilter) && (
              <button
                onClick={() => { setSearchQuery(''); setCityFilter(''); }}
                className="absolute right-xs top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </div>

          {/* Category Chips Scroll */}
          <div className="flex overflow-x-auto gap-xs pb-xs no-scrollbar hide-scrollbar">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex-shrink-0 px-sm py-xs rounded-full text-label-md font-label-md transition-all duration-200 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Map/List Toggle (Floating) */}
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 bg-inverse-surface text-inverse-on-surface rounded-full px-xs py-xs flex items-center shadow-xl">
          <button className="px-md py-xs rounded-full bg-on-surface text-surface text-label-md font-label-md flex items-center gap-xs cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">format_list_bulleted</span> List
          </button>
          <button className="px-md py-xs rounded-full text-inverse-on-surface text-label-md font-label-md flex items-center gap-xs cursor-pointer">
            <span className="material-symbols-outlined text-[18px]">map</span> Map
          </button>
        </div>

        {/* Content Area */}
        {loading && !assets.length ? (
          <div className="flex-1 px-container-margin py-xl text-center text-on-surface-variant">
            Loading available institutional assets...
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="flex-1 px-container-margin py-md flex flex-col items-center justify-center min-h-[530px] text-center" id="empty-state">
            <div className="w-48 h-48 mb-md relative">
              <svg className="w-full h-full text-surface-container-highest absolute inset-0 animate-pulse" viewBox="0 0 200 200">
                <circle cx="100" cy="100" fill="currentColor" opacity="0.5" r="80"></circle>
                <circle cx="100" cy="100" fill="currentColor" opacity="0.8" r="50"></circle>
              </svg>
              <span className="material-symbols-outlined absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-tertiary text-[64px]">search_off</span>
            </div>
            <h2 className="text-headline-md font-headline-md text-on-surface mb-xs font-semibold">No assets found</h2>
            <p className="text-body-md font-body-md text-on-surface-variant mb-lg max-w-[280px]">
              We couldn't find matches for "{searchQuery || selectedCategory}" nearby. Widen your search or clear filters.
            </p>
            <button
              className="px-lg py-sm rounded-full bg-primary-container text-on-primary text-label-md font-label-md shadow-md flex items-center gap-xs active:scale-95 transition-transform cursor-pointer hover:bg-primary transition-colors"
              onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setCityFilter(''); }}
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span> Reset Filters
            </button>
          </div>
        ) : (
          <div className="flex-1 px-container-margin py-md flex flex-col gap-md">
            {filteredAssets.map(asset => (
              <div
                key={asset.id}
                onClick={() => navigate(`/asset/${asset._id || asset.id}`, { state: asset.raw ? { asset: asset.raw } : undefined })}
                className="bg-surface-container-lowest rounded-xl shadow-card overflow-hidden flex flex-col group relative cursor-pointer hover:shadow-elevated transition-shadow duration-300"
              >
                <div className="h-40 w-full relative">
                  <img className="w-full h-full object-cover" src={asset.image} alt={asset.title} />
                  <div className="absolute top-sm right-sm bg-surface-container-lowest/90 backdrop-blur-sm px-xs py-xs rounded-full flex items-center gap-xs text-on-surface text-label-md font-label-md shadow-sm">
                    <span className="material-symbols-outlined text-[14px] text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>star</span> {asset.rating}
                  </div>
                </div>
                <div className="p-md flex flex-col gap-xs">
                  <div className="flex justify-between items-start gap-sm">
                    <h3 className="text-body-lg font-headline-md text-on-surface truncate font-semibold group-hover:text-primary transition-colors">{asset.title}</h3>
                    <div className="text-body-lg font-headline-md text-primary-container whitespace-nowrap font-semibold">₹{Number(asset.price).toLocaleString('en-IN')}<span className="text-label-md font-label-md text-on-surface-variant font-normal">/{asset.unit}</span></div>
                  </div>
                  <div className="flex items-center gap-xs text-body-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px]">location_on</span>
                    <span>{asset.distance} • {asset.location}</span>
                  </div>
                  <div className="mt-xs flex items-center justify-between">
                    <div className={`flex items-center gap-xs ${asset.statusColor === 'secondary' ? 'bg-secondary-container/50 text-on-secondary-container' : 'bg-primary-fixed/50 text-on-primary-fixed'} px-sm py-xs rounded-full`}>
                      <div className={`w-2 h-2 rounded-full ${asset.statusColor === 'secondary' ? 'bg-secondary' : 'bg-primary'}`}></div>
                      <span className="text-label-md font-label-md">{asset.status}</span>
                    </div>
                    {asset.verified && (
                      <div className="flex items-center gap-xs text-secondary text-label-md font-label-md">
                        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span> Verified Institution
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default Explore;
