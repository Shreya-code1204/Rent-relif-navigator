import { useState } from 'react';
import { Compass, MapPin, Building, ChevronDown, ChevronUp, AlertCircle, ArrowRight } from 'lucide-react';

export default function NearbyListingsCard({ 
  neighborhood, 
  bhkType, 
  onViewOwner, 
  nearbyResults, 
  nearbyLoading, 
  nearbyError, 
  onSearchNearby,
  searchRadius,
  setSearchRadius
}) {
  const [expandedArea, setExpandedArea] = useState(null);

  const toggleArea = (areaName) => {
    if (expandedArea === areaName) {
      setExpandedArea(null);
    } else {
      setExpandedArea(areaName);
    }
  };

  const formatCurrency = (val) => {
    if (!val) return 'N/A';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-md p-6 md:p-8 shadow-md w-full relative h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-500/10 border border-indigo-100 rounded-md text-indigo-600">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Nearby Alternatives</h2>
            <p className="text-xs text-slate-500 font-medium">Find better deals in surrounding areas</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={searchRadius}
            onChange={(e) => setSearchRadius(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-md py-2 px-3 text-slate-200 focus:outline-none transition-all duration-300 text-xs cursor-pointer"
          >
            <option value={2}>Within 2 km</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={15}>Within 15 km</option>
          </select>
          <button
            onClick={onSearchNearby}
            disabled={nearbyLoading || !neighborhood}
            className="flex-1 md:flex-none py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md transition-all duration-200 shadow-sm cursor-pointer text-xs disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {nearbyLoading ? 'Searching...' : 'Find Rentals'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4">
        {nearbyError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-md text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{nearbyError}</span>
          </div>
        )}

        {!nearbyResults && !nearbyLoading && !nearbyError && (
          <div className="h-full min-h-[150px] flex flex-col items-center justify-center text-slate-500">
            <Compass className="w-8 h-8 mb-2 opacity-20" />
            <p className="text-sm font-medium">Search to find rentals near {neighborhood || 'your location'}</p>
          </div>
        )}

        {nearbyLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="w-full h-16 bg-slate-800/50 rounded-md animate-pulse"></div>
            ))}
          </div>
        )}

        {nearbyResults && nearbyResults.nearby_areas.map((area, index) => (
          <div key={index} className="bg-slate-800/50 border border-slate-700/50 rounded-md overflow-hidden transition-all duration-300">
            {/* Area Header (Clickable) */}
            <div 
              onClick={() => toggleArea(area.area_name)}
              className="p-4 cursor-pointer hover:bg-slate-800 transition-colors flex items-center justify-between"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  {area.area_name}
                  <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-700">
                    {area.distance_km} km away
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-1 pl-5.5">
                  Avg {bhkType} Rent: <span className="font-semibold text-slate-300">{formatCurrency(area.avg_rent)}</span>
                </p>
              </div>
              <div className="text-slate-500">
                {expandedArea === area.area_name ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </div>
            </div>

            {/* Expanded Listings */}
            {expandedArea === area.area_name && (
              <div className="bg-slate-900 p-4 border-t border-slate-700/50 space-y-3">
                {area.listings && area.listings.length > 0 ? (
                  area.listings.map((listing, idx) => (
                    <div key={idx} className="bg-slate-800 border border-slate-700 rounded-md p-3 flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:border-indigo-500/50 transition-colors">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-slate-200">{listing.listing_title}</h4>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span className="text-indigo-400 font-bold">{formatCurrency(listing.rent_amount)}</span>
                          {listing.area_sqft && <span>• {listing.area_sqft} sqft</span>}
                          {listing.owner_type && <span>• By {listing.owner_type}</span>}
                        </div>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewOwner(listing.source_url);
                        }}
                        className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-indigo-600 text-white rounded transition-colors flex items-center justify-center gap-1 shrink-0 cursor-pointer"
                      >
                        Contact Owner <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 text-center py-2">No active listings found in this area.</p>
                )}
              </div>
            )}
          </div>
        ))}

        {nearbyResults?.is_mock_data && (
          <div className="mt-4 pt-3 border-t border-slate-700 text-[10px] text-slate-500 flex items-center justify-between">
            <span>⚠️ Live scraping limited</span>
            <span className="italic">Showing offline estimates</span>
          </div>
        )}
      </div>
    </div>
  );
}
