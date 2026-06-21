import { useState } from 'react';
import { Building2, Sparkles, MapPin, ClipboardList, TrendingDown, TrendingUp, CircleAlert, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import CommuteWidget from './CommuteWidget.jsx';
import CostBreakdown from './CostBreakdown.jsx';
import ScamRiskCard from './ScamRiskCard.jsx';
import AnimatedHeading from './AnimatedHeading.jsx';
import FadeIn from './FadeIn.jsx';
import { HoverEffect } from './ui/card-hover-effect.jsx';
import NearbyListingsCard from './NearbyListingsCard.jsx';
import OwnerDetailsCard from './OwnerDetailsCard.jsx';

function App() {
  // Input parameters (Left Column)
  const [neighborhood, setNeighborhood] = useState('Koramangala');
  const [customNeighborhood, setCustomNeighborhood] = useState('');
  const [isCustomLoc, setIsCustomLoc] = useState(false);
  const [bhkType, setBhkType] = useState('2BHK');
  const [rentAsked, setRentAsked] = useState(25000);
  const [deposit, setDeposit] = useState(100000);
  const [brokerage, setBrokerage] = useState(20000);

  // Commute widget state parameters (Right Column)
  const [commuteOrigin, setCommuteOrigin] = useState('Koramangala');
  const [commuteDestination, setCommuteDestination] = useState('Manyata Tech Park, Bangalore');
  const [commuteLoading, setCommuteLoading] = useState(false);
  const [commuteResult, setCommuteResult] = useState(null);
  const [commuteError, setCommuteError] = useState('');

  // Scraping states (Top Bar)
  const [scrapingUrl, setScrapingUrl] = useState('');
  const [scraping, setScraping] = useState(false);
  const [scrapeSuccessMsg, setScrapeSuccessMsg] = useState('');
  const [scrapeError, setScrapeError] = useState('');

  // Fair Rent Score states
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [analyzeResult, setAnalyzeResult] = useState(null);

  // Scam Detection states
  const [listingText, setListingText] = useState('');
  const [scamLoading, setScamLoading] = useState(false);
  const [scamResult, setScamResult] = useState(null);
  const [scamError, setScamError] = useState('');

  // Nearby Search states
  const [nearbyResults, setNearbyResults] = useState(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState('');
  const [searchRadius, setSearchRadius] = useState(5);

  // Owner Details states
  const [ownerDetails, setOwnerDetails] = useState(null);
  const [ownerLoading, setOwnerLoading] = useState(false);

  // Handle URL Scrape & Autofill
  const handleScrape = async (e) => {
    e.preventDefault();
    setScrapeError('');
    setScrapeSuccessMsg('');
    
    if (!scrapingUrl.trim()) {
      setScrapeError('Please paste a property listing URL first.');
      return;
    }

    setScraping(true);
    try {
      const response = await axios.post('/api/scrape', { url: scrapingUrl });
      const { rent_amount, rent_asked, bhk_type, neighborhood: scrapedNeighborhood } = response.data;

      const rent = rent_amount || rent_asked;
      const populatedFields = [];

      if (rent) {
        setRentAsked(rent);
        setDeposit(rent * 4); // default standard deposit estimate
        setBrokerage(Math.round(rent * 0.8)); // default standard brokerage estimate
        populatedFields.push(`Rent: ${formatCurrency(rent)}`);
      }

      if (bhk_type) {
        const bhkUpper = bhk_type.toUpperCase().trim();
        if (bhkUpper.includes('1')) setBhkType('1BHK');
        else if (bhkUpper.includes('2')) setBhkType('2BHK');
        else if (bhkUpper.includes('3')) setBhkType('3BHK');
        populatedFields.push(`BHK: ${bhk_type}`);
      }

      if (scrapedNeighborhood) {
        setIsCustomLoc(true);
        setCustomNeighborhood(scrapedNeighborhood);
        setCommuteOrigin(scrapedNeighborhood); // Autofills property address in CommuteWidget
        populatedFields.push(`Locality: "${scrapedNeighborhood}"`);
      }

      if (populatedFields.length > 0) {
        setScrapeSuccessMsg(
          `Import complete! Populated: ${populatedFields.join(', ')}. Please verify below.`
        );
      } else {
        setScrapeError(
          'Listing import completed. Selectors failed to locate text. Please fill in details manually.'
        );
      }

    } catch (err) {
      console.error(err);
      setScrapeError('Connection to scrape service failed. Ensure the server is active.');
    } finally {
      setScraping(false);
    }
  };

  // Handle Fair Rent Score Analysis
  const handleAnalyzeRent = async (e) => {
    e.preventDefault();
    setAnalyzeError('');
    setAnalyzeResult(null);

    const activeNeighborhood = isCustomLoc ? customNeighborhood : neighborhood;

    if (!activeNeighborhood.trim()) {
      setAnalyzeError('Please provide a property neighborhood/locality.');
      return;
    }

    setAnalyzeLoading(true);
    try {
      const response = await axios.post('/api/analyze', {
        neighborhood: activeNeighborhood,
        rent_asked: rentAsked,
        bhk_type: bhkType
      });
      setAnalyzeResult(response.data);
    } catch (err) {
      console.error(err);
      setAnalyzeError(
        err.response?.data?.error || 
        'Could not fetch average rent data. Make sure backend is running.'
      );
    } finally {
      setAnalyzeLoading(false);
    }
  };

  // Handle Scam Detection
  const handleAnalyzeScam = async () => {
    setScamError('');
    setScamResult(null);

    if (!listingText.trim()) {
      setScamError('Please provide the listing text description.');
      return;
    }

    const activeNeighborhood = isCustomLoc ? customNeighborhood : neighborhood;

    if (!activeNeighborhood.trim()) {
      setScamError('Please provide a property neighborhood/locality first.');
      return;
    }

    setScamLoading(true);
    try {
      const response = await axios.post('/api/scam-detect', {
        listing_text: listingText,
        neighborhood: activeNeighborhood,
        rent_asked: rentAsked,
        bhk_type: bhkType
      });
      setScamResult(response.data);
    } catch (err) {
      console.error(err);
      setScamError(
        err.response?.data?.error || 
        'Could not analyze scam risk. Make sure backend is running.'
      );
    } finally {
      setScamLoading(false);
    }
  };

  // Handle Nearby Search
  const handleNearbySearch = async () => {
    setNearbyError('');
    setNearbyResults(null);

    const activeNeighborhood = isCustomLoc ? customNeighborhood : neighborhood;

    if (!activeNeighborhood.trim()) {
      setNearbyError('Please provide a property neighborhood/locality first.');
      return;
    }

    setNearbyLoading(true);
    try {
      const response = await axios.post('/api/nearby-listings', {
        neighborhood: activeNeighborhood,
        bhk_type: bhkType,
        radius_km: searchRadius
      });
      setNearbyResults(response.data);
    } catch (err) {
      console.error(err);
      setNearbyError(
        err.response?.data?.error || 
        'Could not fetch nearby listings. Make sure backend is running.'
      );
    } finally {
      setNearbyLoading(false);
    }
  };

  // Handle View Owner Details
  const handleViewOwner = async (url) => {
    setOwnerDetails(null);
    setOwnerLoading(true);
    
    // Scroll to the bottom to show the owner card if it's not in view
    setTimeout(() => {
      document.getElementById('owner-details-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);

    try {
      const response = await axios.post('/api/owner-details', { url });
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

  return (
    <div className="bg-slate-950 text-slate-200 flex flex-col font-sans relative w-full overflow-x-hidden">
      
      {/* Hero Section */}
      <div className="relative min-h-screen flex flex-col w-full bg-black">
        {/* Video Background */}
        <video
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover z-0"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260403_050628_c4e32401-fab4-4a27-b7a8-6e9291cd5959.mp4"
        />

        {/* Navbar */}
        <div className="relative z-10 px-6 md:px-12 lg:px-16 pt-6">
          <nav className="liquid-glass rounded-xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-semibold tracking-tight text-white flex items-center gap-2">
                <Building2 className="w-6 h-6 text-white" />
                RentRelief <span className="text-white/70 font-medium">Navigator</span>
              </span>
            </div>
            <div className="hidden md:flex items-center gap-8 text-sm text-white/90">
              <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}>
                Analyzer
              </span>
              <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}>
                Commute
              </span>
              <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}>
                Safety
              </span>
            </div>
            <button 
              onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-white text-black px-6 py-2 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors cursor-pointer"
            >
              Start Analysis
            </button>
          </nav>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 px-6 md:px-12 lg:px-16 flex-1 flex flex-col justify-end pb-12 lg:pb-16">
          <div className="lg:grid lg:grid-cols-2 lg:items-end gap-8">
            <div>
              <AnimatedHeading 
                text={"Find Your Next\nProperty Value."}
                className="text-white text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-normal mb-4 leading-tight"
              />
              <FadeIn delay={800} duration={1000}>
                <p className="text-base md:text-lg text-gray-300 mb-6 max-w-xl">
                  Import property details, analyze market rates, check scam risks, and estimate commute times in seconds.
                </p>
              </FadeIn>
              <FadeIn delay={1200} duration={1000}>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}
                    className="bg-white text-black px-8 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    Start a Check
                  </button>
                  <button 
                    onClick={() => document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })}
                    className="liquid-glass border border-white/20 text-white px-8 py-3 rounded-lg font-medium hover:bg-white hover:text-black transition-colors duration-300 cursor-pointer"
                  >
                    Explore Features
                  </button>
                </div>
              </FadeIn>
            </div>
            <div className="flex items-end justify-start lg:justify-end mt-8 lg:mt-0">
              <FadeIn delay={1400} duration={1000}>
                <div className="liquid-glass border border-white/20 px-6 py-3 rounded-xl">
                  <span className="text-white text-lg md:text-xl lg:text-2xl font-light">
                    Analyze. Verify. Commute.
                  </span>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </div>

      {/* Dark-to-Light Transition */}
      <div className="w-full h-24 bg-gradient-to-b from-black to-slate-950" />

      {/* Main Workspace */}
      <div className="bg-slate-950">
        <main id="workspace" className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 pb-20 w-full flex flex-col gap-12">

          {/* Section Heading */}
          <div className="text-center pt-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Rent & Commute Estimator
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Your Rental Analysis Workspace
            </h2>
            <p className="text-slate-400 text-sm mt-2 max-w-xl mx-auto">
              Import listings, compare market rates, check scam risks, and estimate your daily commute — all in one place.
            </p>
          </div>

          {/* URL Import Bar */}
          <HoverEffect className="columns-1 lg:columns-1 mb-6" items={[{
            id: 'import',
            content: (
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Check a Property</h2>
                    <p className="text-xs text-slate-400 max-w-[280px] md:max-w-sm leading-relaxed">
                      Paste a link from 99acres, MagicBricks, or Housing.com to instantly analyze the real cost.
                    </p>
                  </div>
                </div>
                
                <form onSubmit={handleScrape} className="flex-1 w-full flex gap-3">
                  <input
                    type="text"
                    value={scrapingUrl}
                    onChange={(e) => setScrapingUrl(e.target.value)}
                    placeholder="Paste property listing URL..."
                    className="flex-1 bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-3.5 px-5 text-slate-200 placeholder-slate-500 focus:outline-none transition-all duration-300 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={scraping}
                    className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 disabled:opacity-75 disabled:cursor-not-allowed shadow-sm hover:shadow-md cursor-pointer shrink-0 min-w-[160px]"
                  >
                    {scraping ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Importing...
                      </>
                    ) : (
                      'Import Listing'
                    )}
                  </button>
                </form>
              </div>
            )
          }]} />

          {/* Scraper Messages */}
          {scrapeSuccessMsg && (
            <div className="mt-4 mb-6 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-medium">{scrapeSuccessMsg}</span>
            </div>
          )}

          {scrapeError && (
            <div className="mt-4 mb-6 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs flex items-center gap-2">
              <CircleAlert className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="font-medium">{scrapeError}</span>
            </div>
          )}

          {/* Tool Cards Grid */}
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
                    {/* Locality Input */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-slate-400">Neighborhood</label>
                        <button
                          type="button"
                          onClick={() => setIsCustomLoc(!isCustomLoc)}
                          className="text-[10px] text-blue-400 hover:text-blue-300 font-bold transition-colors cursor-pointer"
                        >
                          {isCustomLoc ? 'Choose from list' : 'Enter custom address'}
                        </button>
                      </div>
                      {isCustomLoc ? (
                        <div className="relative">
                          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            value={customNeighborhood}
                            onChange={(e) => {
                              setCustomNeighborhood(e.target.value);
                              setCommuteOrigin(e.target.value);
                            }}
                            placeholder="e.g. Whitefield"
                            className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:outline-none transition-all duration-300 text-sm"
                          />
                        </div>
                      ) : (
                        <div className="relative">
                          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <select
                            value={neighborhood}
                            onChange={(e) => {
                              setNeighborhood(e.target.value);
                              setCommuteOrigin(e.target.value);
                            }}
                            className="w-full bg-slate-800 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-lg py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none transition-all duration-300 text-sm cursor-pointer"
                          >
                            <option value="Koramangala">Koramangala</option>
                            <option value="Indiranagar">Indiranagar</option>
                            <option value="HSR Layout">HSR Layout</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* BHK & Rent */}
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

                    {/* Deposit & Brokerage */}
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
                      {analyzeLoading ? 'Calculating Score...' : 'Calculate Fair Rent Score'}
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
                    {/* Circular Gauge */}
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
                    {/* Rent Analytics */}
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
                  neighborhood={isCustomLoc ? customNeighborhood : neighborhood}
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

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-800 py-8 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} RentRelief Navigator. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
