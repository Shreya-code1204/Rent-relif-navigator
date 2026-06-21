import React from 'react';
import { MapPin, Building, Clock, ArrowRight } from 'lucide-react';
import axios from 'axios';

export default function CommuteWidget({
  origin = '',
  setOrigin,
  destination = '',
  setDestination,
  result = null,
  setResult,
  loading = false,
  setLoading,
  error = '',
  setError
}) {

  const handleCalculate = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!origin.trim() || !destination.trim()) {
      setError('Please fill in both the property and office locations.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/commute', {
        origin: origin,
        destination: destination
      });
      setResult(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to calculate commute. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const durationText = result && (typeof result.duration === 'object' ? result.duration?.text : result.duration);
  const distanceText = result && (typeof result.distance === 'object' ? result.distance?.text : result.distance);

  return (
    <div className="w-full bg-white border border-slate-200/60 rounded-md p-6 md:p-8 shadow-md relative">
      
      <div className="flex items-center gap-2 mb-6">
        <div className="p-1.5 bg-blue-50 border border-blue-100 rounded-md text-blue-600">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">Your Daily Commute</h2>
          <p className="text-xs text-slate-500 font-medium">Estimate travel time and distance to your office</p>
        </div>
      </div>

      <form onSubmit={handleCalculate} className="space-y-4">
        {/* Property Location Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block">Property Address</label>
          <div className="relative flex items-center">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <MapPin className="w-4.5 h-4.5" />
            </div>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Koramangala, Bangalore"
              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-3 pl-11 pr-4 text-slate-800 placeholder-slate-400 focus:outline-none transition-all duration-300 text-sm"
            />
          </div>
        </div>

        {/* Office Location Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 block">Office Address</label>
          <div className="relative flex items-center">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Building className="w-4.5 h-4.5" />
            </div>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Manyata Tech Park, Bangalore"
              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-3 pl-11 pr-4 text-slate-800 placeholder-slate-400 focus:outline-none transition-all duration-300 text-sm"
            />
          </div>
        </div>

        {/* Calculate Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer text-sm"
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Calculating...
            </>
          ) : (
            <>
              Calculate Commute <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center gap-2 animate-in fade-in duration-300">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="mt-6 p-5 bg-slate-50 border border-slate-200/80 rounded-md relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="grid grid-cols-2 gap-4">
            {/* Travel Duration */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                Travel Time
              </div>
              <p className="text-xl font-extrabold text-slate-900">
                {durationText}
              </p>
            </div>

            {/* Travel Distance */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                Distance
              </div>
              <p className="text-xl font-extrabold text-slate-900">
                {distanceText}
              </p>
            </div>
          </div>

          {result.is_mock_data && (
            <div className="mt-4 pt-3 border-t border-slate-200 text-[10px] text-slate-400 flex items-center justify-between">
              <span>⚠️ Estimated values (offline)</span>
              <span className="italic">Standard estimate</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
