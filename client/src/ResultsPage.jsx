import React, { useState, useEffect } from 'react';
import { Sparkles, MapPin, ClipboardList, TrendingDown, TrendingUp, ArrowLeft } from 'lucide-react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import CommuteWidget from './CommuteWidget.jsx';
import CostBreakdown from './CostBreakdown.jsx';
import ScamRiskCard from './ScamRiskCard.jsx';
import { HoverEffect } from './ui/card-hover-effect.jsx';
import NearbyListingsCard from './NearbyListingsCard.jsx';
import OwnerDetailsCard from './OwnerDetailsCard.jsx';
import { AuroraBackground } from './ui/aurora-background.jsx';

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const scrapedData = location.state?.scrapedData;

  const [neighborhood, setNeighborhood] = useState('Koramangala');
  const [bhkType, setBhkType] = useState('2BHK');
  const [rentAsked, setRentAsked] = useState(25000);
  const [deposit, setDeposit] = useState(100000);
  const [brokerage, setBrokerage] = useState(20000);

  const [commuteOrigin, setCommuteOrigin] = useState('Koramangala');
  const [commuteDestination, setCommuteDestination] = useState('Manyata Tech Park, Bangalore');
  const [commuteLoading, setCommuteLoading] = useState(false);
  const [commuteResult, setCommuteResult] = useState(null);
  const [commuteError, setCommuteError] = useState('');

  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [analyzeResult, setAnalyzeResult] = useState(null);

  const [listingText, setListingText] = useState('');
  const [scamLoading, setScamLoading] = useState(false);
  const [scamResult, setScamResult] = useState(null);
  const [scamError, setScamError] = useState('');

  const [nearbyResults, setNearbyResults] = useState(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState('');
  const [searchRadius, setSearchRadius] = useState(5);

  const [ownerDetails, setOwnerDetails] = useState(null);
  const [ownerLoading, setOwnerLoading] = useState(false);

  // Initialize data and auto-trigger analysis
  useEffect(() => {
    if (!scrapedData) {
      navigate('/import', { 
        state: { 
          error: 'No URL or data found due to empty URL or empty input. Please import the stuff.' 
        } 
      });
      return;
    }

    const rent = scrapedData.rent_amount || scrapedData.rent_asked || 25000;
    const bhk = scrapedData.bhk_type ? scrapedData.bhk_type.toUpperCase().replace(/\s/g, '') : '2BHK';
    const loc = scrapedData.neighborhood || 'Koramangala';

    setRentAsked(rent);
    setDeposit(rent * 4);
    setBrokerage(Math.round(rent * 0.8));
    setBhkType(bhk.includes('1') ? '1BHK' : bhk.includes('3') ? '3BHK' : '2BHK');
    setNeighborhood(loc);
    setCommuteOrigin(loc);
    
    // Removed auto-population of listingText

    // Auto-trigger Rent Analysis
    triggerRentAnalysis(loc, rent, bhk);
    
    // Removed auto-trigger of Scam Detection

    // Auto-trigger Nearby Search
    triggerNearbySearch(loc, bhk, 5);

  }, [scrapedData, navigate]);

  const triggerRentAnalysis = async (loc, rent, bhk) => {
    setAnalyzeLoading(true);
    setAnalyzeError('');
    try {
      const response = await axios.post('/api/analyze', {
        neighborhood: loc,
        rent_asked: rent,
        bhk_type: bhk
      });
      setAnalyzeResult(response.data);
    } catch (err) {
      console.error(err);
      setAnalyzeError(err.response?.data?.error || 'Could not fetch average rent data.');
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const triggerScamAnalysis = async (text, loc, rent, bhk) => {
    setScamLoading(true);
    setScamError('');
    try {
      const response = await axios.post('/api/scam-detect', {
        listing_text: text,
        neighborhood: loc,
        rent_asked: rent,
        bhk_type: bhk
      });
      setScamResult(response.data);
    } catch (err) {
      console.error(err);
      setScamError(err.response?.data?.error || 'Could not analyze scam risk.');
    } finally {
      setScamLoading(false);
    }
  };

  const triggerNearbySearch = async (loc, bhk, radius) => {
    setNearbyLoading(true);
    setNearbyError('');
    try {
      const response = await axios.post('/api/nearby-listings', {
        neighborhood: loc,
        bhk_type: bhk,
        radius_km: radius
      });
      setNearbyResults(response.data);
    } catch (err) {
      console.error(err);
      setNearbyError(err.response?.data?.error || 'Could not fetch nearby listings.');
    } finally {
      setNearbyLoading(false);
    }
  };

  const handleAnalyzeRent = (e) => {
    e.preventDefault();
    triggerRentAnalysis(neighborhood, rentAsked, bhkType);
  };

  const handleAnalyzeScam = () => {
    if (!listingText.trim()) {
      setScamError('Please provide the listing text description.');
      return;
    }
    triggerScamAnalysis(listingText, neighborhood, rentAsked, bhkType);
  };

  const handleNearbySearch = () => {
    triggerNearbySearch(neighborhood, bhkType, searchRadius);
  };

  const handleViewOwner = async (listing) => {
    setOwnerDetails(null);
    setOwnerLoading(true);
    
    setTimeout(() => {
      document.getElementById('owner-details-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);

    if (listing.is_mock || (listing.source_url && listing.source_url.includes('mock-listing'))) {
      setTimeout(() => {
        setOwnerDetails({
          owner_name: listing.owner_name,
          owner_phone: listing.owner_phone,
          owner_email: listing.owner_email,
          owner_type: listing.owner_type,
          source_url: listing.source_url,
          requires_login: false
        });
        setOwnerLoading(false);
      }, 800);
      return;
    }

    try {
      const response = await axios.post('/api/owner-details', { url: listing.source_url });
      setOwnerDetails(response.data);
    } catch (err) {
      console.error(err);
      setOwnerDetails({
        error: err.response?.data?.error || 'Failed to extract owner details.'
      });
    } finally {
      setOwnerLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10';
    if (score >= 50) return 'text-amber-400 border-amber-500/20 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/20 bg-rose-500/10';
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  if (!scrapedData) return null; // Prevent flicker before redirect

  return (
    <AuroraBackground>
      <div className="absolute inset-0 overflow-y-auto z-10 w-full">
        {/* Navigation Bar inside Features Page */}
        <div className="sticky top-0 z-50 px-6 py-4 backdrop-blur-md bg-slate-950/50 border-b border-white/10 w-full flex justify-between items-center">
          <Link to="/import" className="text-white hover:text-gray-300 transition-colors flex items-center gap-2 text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Import
          </Link>
          <div className="text-white font-semibold">Analysis Results</div>
        </div>

        <main id="workspace" className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 pb-20 pt-12 w-full flex flex-col gap-12">
          
          <div className="text-center pt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Results Generated
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-blue-500">
              Your Rental Analysis Workspace
            </h2>
            <p className="text-slate-300 text-sm mt-2 max-w-xl mx-auto">
              Here are your automatically calculated results based on the imported listing.
            </p>
          </div>

          <HoverEffect items={[
            {
              id: 'property-details',
              content: (
                <>
                  <div className="flex items-center gap-2 mb-6">
                    <div className="p-1.5 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-500">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">Property Details</h2>
                      <p className="text-xs text-slate-400 font-medium">Verify the pricing and location details for the property</p>
                    </div>
                  </div>

                  <form onSubmit={handleAnalyzeRent} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400">Neighborhood</label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={neighborhood}
                          onChange={(e) => {
                            setNeighborhood(e.target.value);
                            setCommuteOrigin(e.target.value);
                          }}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:outline-none transition-all duration-300 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">BHK</label>
                        <select
                          value={bhkType}
                          onChange={(e) => setBhkType(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 px-3 text-slate-200 focus:outline-none transition-all duration-300 text-sm cursor-pointer"
                        >
                          <option value="1BHK">1 BHK</option>
                          <option value="2BHK">2 BHK</option>
                          <option value="3BHK">3 BHK</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">Monthly Rent (₹)</label>
                        <input
                          type="number"
                          value={rentAsked}
                          onChange={(e) => setRentAsked(Number(e.target.value))}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 px-3 text-slate-200 focus:outline-none transition-all duration-300 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">Security Deposit (₹)</label>
                        <input
                          type="number"
                          value={deposit}
                          onChange={(e) => setDeposit(Number(e.target.value))}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 px-3 text-slate-200 focus:outline-none transition-all duration-300 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">Brokerage Fee (₹)</label>
                        <input
                          type="number"
                          value={brokerage}
                          onChange={(e) => setBrokerage(Number(e.target.value))}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 px-3 text-slate-200 focus:outline-none transition-all duration-300 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={analyzeLoading}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer text-sm"
                    >
                      {analyzeLoading ? 'Calculating Score...' : 'Recalculate Fair Rent Score'}
                    </button>
                  </form>

                  {analyzeError && (
                    <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                      <span>{analyzeError}</span>
                    </div>
                  )}
                </>
              )
            },
            ...(analyzeResult ? [
              {
                id: 'score',
                content: (
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="#1e293b" strokeWidth="7" fill="transparent" />
                        <circle
                          cx="48" cy="48" r="40"
                          stroke="currentColor" strokeWidth="7" fill="transparent"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 - (analyzeResult.fair_rent_score / 100) * (2 * Math.PI * 40)}
                          strokeLinecap="round"
                          className={`${
                            analyzeResult.fair_rent_score >= 75 ? 'text-emerald-400' :
                            analyzeResult.fair_rent_score >= 50 ? 'text-amber-400' : 'text-rose-400'
                          } transition-all duration-1000 ease-out`}
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-extrabold text-white leading-none">{analyzeResult.fair_rent_score}</span>
                        <span className="text-[8px] uppercase font-bold text-slate-400 mt-0.5">Score</span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-2 text-center md:text-left">
                      <div className="flex items-center justify-center md:justify-start gap-2">
                        <h3 className="text-base font-extrabold text-white">Value Analysis</h3>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide border ${getScoreColor(analyzeResult.fair_rent_score)}`}>
                          {analyzeResult.fair_rent_score >= 75 ? 'Good Deal' :
                           analyzeResult.fair_rent_score >= 50 ? 'Fair Rate' : 'Overpriced'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Asked Rent: <span className="text-slate-200 font-bold">{formatCurrency(analyzeResult.rent_asked)}</span> (Market Avg: {formatCurrency(analyzeResult.average_rent)})
                      </p>
                      <div className="text-xs font-semibold">
                        {analyzeResult.rent_asked < analyzeResult.average_rent ? (
                          <div className="flex items-center justify-center md:justify-start gap-1 text-emerald-400">
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>Saves you {formatCurrency(analyzeResult.average_rent - analyzeResult.rent_asked)}/mo compared to averages.</span>
                          </div>
                        ) : analyzeResult.rent_asked > analyzeResult.average_rent ? (
                          <div className="flex items-center justify-center md:justify-start gap-1 text-rose-400">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>Premium of {formatCurrency(analyzeResult.rent_asked - analyzeResult.average_rent)}/mo above averages.</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Perfect match with market averages.</span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              },
              {
                id: 'cost-breakdown',
                content: <CostBreakdown baseRent={rentAsked} deposit={deposit} brokerage={brokerage} />
              }
            ] : []),
            {
              id: 'commute',
              content: (
                <CommuteWidget
                  origin={commuteOrigin}
                  setOrigin={setCommuteOrigin}
                  destination={commuteDestination}
                  setDestination={setCommuteDestination}
                  result={commuteResult}
                  setResult={setCommuteResult}
                  loading={commuteLoading}
                  setLoading={setCommuteLoading}
                  error={commuteError}
                  setError={setCommuteError}
                />
              )
            },
            {
              id: 'scam-risk',
              content: (
                <ScamRiskCard
                  listingText={listingText}
                  setListingText={setListingText}
                  loading={scamLoading}
                  result={scamResult}
                  error={scamError}
                  onAnalyze={handleAnalyzeScam}
                />
              )
            },
            {
              id: 'nearby-listings',
              content: (
                <NearbyListingsCard
                  neighborhood={neighborhood}
                  bhkType={bhkType}
                  nearbyResults={nearbyResults}
                  nearbyLoading={nearbyLoading}
                  nearbyError={nearbyError}
                  onSearchNearby={handleNearbySearch}
                  searchRadius={searchRadius}
                  setSearchRadius={setSearchRadius}
                  onViewOwner={handleViewOwner}
                />
              )
            },
            {
              id: 'owner-details',
              content: (
                <div id="owner-details-section" className="h-full">
                  <OwnerDetailsCard 
                    ownerDetails={ownerDetails} 
                    loading={ownerLoading} 
                  />
                </div>
              )
            }
          ]} />

        </main>
      </div>
    </AuroraBackground>
  );
}
