import React, { useState } from 'react';
import { Building2, Sparkles, ShieldCheck, ArrowRight, MapPin, Building, ClipboardList, TrendingDown, TrendingUp, CircleAlert, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import CommuteWidget from './CommuteWidget.jsx';
import CostBreakdown from './CostBreakdown.jsx';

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

  const getScoreColor = (score) => {
    if (score >= 75) return 'text-emerald-700 border-emerald-250 bg-emerald-50';
    if (score >= 50) return 'text-amber-700 border-amber-250 bg-amber-50';
    return 'text-rose-700 border-rose-250 bg-rose-50';
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans relative">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-sky-500 rounded-md shadow-md shadow-blue-500/10">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-extrabold text-slate-900 tracking-tight">
              RentRelief <span className="text-blue-600 font-medium">Navigator</span>
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span className="flex items-center gap-1 font-medium">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Verified Calculations
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-10 w-full flex flex-col gap-8">
        
        {/* Title Block */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-100 bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Rent & Commute Estimator
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Find Your Next Property Value
          </h1>
          <p className="text-slate-500 text-sm max-w-2xl">
            Import property details directly from listing links, check local neighborhood averages, and estimate commute times to your office.
          </p>
        </div>

        {/* Top Section: URL input bar */}
        <div className="w-full bg-white border border-slate-200 rounded-md p-6 shadow-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3 shrink-0">
              <div className="p-2.5 bg-blue-50 border border-blue-100 text-blue-600 rounded-md">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Check a Property</h2>
                <p className="text-xs text-slate-500 max-w-[280px] md:max-w-sm leading-relaxed">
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
                className="flex-1 bg-white border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-3.5 px-5 text-slate-800 placeholder-slate-400 focus:outline-none transition-all duration-300 text-sm shadow-sm"
              />
              <button
                type="submit"
                disabled={scraping}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 disabled:opacity-75 disabled:cursor-not-allowed shadow-sm hover:shadow-md cursor-pointer shrink-0 min-w-[160px]"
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

          {/* Scraper Messages */}
          {scrapeSuccessMsg && (
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-md text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{scrapeSuccessMsg}</span>
            </div>
          )}

          {scrapeError && (
            <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center gap-2 animate-in fade-in duration-300">
              <CircleAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-medium">{scrapeError}</span>
            </div>
          )}
        </div>

        {/* Workspace Columns (Split below URL bar) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start w-full">
          
          {/* LEFT COLUMN: Extracted Property Data Form & calculated Fair Rent Score */}
          <div className="flex flex-col gap-6">
            
            {/* Input Form Card */}
            <div className="bg-white border border-slate-200/60 rounded-md p-6 md:p-8 shadow-md">
              
              <div className="flex items-center gap-2 mb-6">
                <div className="p-1.5 bg-blue-50 border border-blue-100 rounded-md text-blue-600">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Property Details</h2>
                  <p className="text-xs text-slate-500 font-medium">Verify the pricing and location details for the property</p>
                </div>
              </div>

              <form onSubmit={handleAnalyzeRent} className="space-y-4">
                {/* Locality Input */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-600">Neighborhood</label>
                    <button
                      type="button"
                      onClick={() => setIsCustomLoc(!isCustomLoc)}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold transition-colors cursor-pointer"
                    >
                      {isCustomLoc ? 'Choose from list' : 'Enter custom address'}
                    </button>
                  </div>
                  {isCustomLoc ? (
                    <div className="relative">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={customNeighborhood}
                        onChange={(e) => {
                          setCustomNeighborhood(e.target.value);
                          setCommuteOrigin(e.target.value); // Sync with Commute origin property
                        }}
                        placeholder="e.g. Whitefield"
                        className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 pl-10 pr-4 text-slate-800 placeholder-slate-400 focus:outline-none transition-all duration-300 text-sm"
                      />
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <select
                        value={neighborhood}
                        onChange={(e) => {
                          setNeighborhood(e.target.value);
                          setCommuteOrigin(e.target.value); // Sync with Commute origin property
                        }}
                        className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 pl-10 pr-4 text-slate-800 focus:outline-none transition-all duration-300 text-sm cursor-pointer"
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
                    <label className="text-xs font-semibold text-slate-600">BHK</label>
                    <select
                      value={bhkType}
                      onChange={(e) => setBhkType(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 px-3 text-slate-800 focus:outline-none transition-all duration-300 text-sm cursor-pointer"
                    >
                      <option value="1BHK">1 BHK</option>
                      <option value="2BHK">2 BHK</option>
                      <option value="3BHK">3 BHK</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Monthly Rent (₹)</label>
                    <input
                      type="number"
                      value={rentAsked}
                      onChange={(e) => setRentAsked(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 px-3 text-slate-800 focus:outline-none transition-all duration-300 text-sm"
                    />
                  </div>
                </div>

                {/* Deposit & Brokerage Fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Security Deposit (₹)</label>
                    <input
                      type="number"
                      value={deposit}
                      onChange={(e) => setDeposit(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 px-3 text-slate-800 focus:outline-none transition-all duration-300 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Brokerage Fee (₹)</label>
                    <input
                      type="number"
                      value={brokerage}
                      onChange={(e) => setBrokerage(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 px-3 text-slate-800 focus:outline-none transition-all duration-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={analyzeLoading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer text-sm"
                >
                  {analyzeLoading ? 'Calculating Score...' : 'Calculate Fair Rent Score'}
                </button>
              </form>

              {analyzeError && (
                <div className="mt-4 p-3 bg-rose-55 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse shrink-0" />
                  <span>{analyzeError}</span>
                </div>
              )}
            </div>

            {/* Score & Cost Breakdown Display Card (Renders below forms when calculated) */}
            {analyzeResult && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-400">
                {/* Circular Score display card */}
                <div className="bg-white border border-slate-200 rounded-md p-6 md:p-8 shadow-sm relative overflow-hidden">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    {/* Visual Circular Gauge */}
                    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke="#f1f5f9"
                          strokeWidth="7"
                          fill="transparent"
                        />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          stroke="currentColor"
                          strokeWidth="7"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 - (analyzeResult.fair_rent_score / 100) * (2 * Math.PI * 40)}
                          strokeLinecap="round"
                          className={`${
                            analyzeResult.fair_rent_score >= 75 ? 'text-emerald-500' :
                            analyzeResult.fair_rent_score >= 50 ? 'text-amber-500' : 'text-rose-500'
                          } transition-all duration-1000 ease-out`}
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-extrabold text-slate-900 leading-none">
                          {analyzeResult.fair_rent_score}
                        </span>
                        <span className="text-[8px] uppercase font-bold text-slate-400 mt-0.5">Score</span>
                      </div>
                    </div>

                    {/* Rent Analytics */}
                    <div className="flex-1 space-y-2 text-center md:text-left">
                      <div className="flex items-center justify-center md:justify-start gap-2">
                        <h3 className="text-base font-extrabold text-slate-900">Value Analysis</h3>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide border ${getScoreColor(analyzeResult.fair_rent_score)}`}>
                          {analyzeResult.fair_rent_score >= 75 ? 'Good Deal' :
                           analyzeResult.fair_rent_score >= 50 ? 'Fair Rate' : 'Overpriced'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Asked Rent: <span className="text-slate-800 font-bold">{formatCurrency(analyzeResult.rent_asked)}</span> (Market Avg: {formatCurrency(analyzeResult.average_rent)})
                      </p>
                      <div className="text-xs font-semibold">
                        {analyzeResult.rent_asked < analyzeResult.average_rent ? (
                          <div className="flex items-center justify-center md:justify-start gap-1 text-emerald-600">
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>Saves you {formatCurrency(analyzeResult.average_rent - analyzeResult.rent_asked)}/mo compared to averages.</span>
                          </div>
                        ) : analyzeResult.rent_asked > analyzeResult.average_rent ? (
                          <div className="flex items-center justify-center md:justify-start gap-1 text-rose-600">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>Premium of {formatCurrency(analyzeResult.rent_asked - analyzeResult.average_rent)}/mo above averages.</span>
                          </div>
                        ) : (
                          <span className="text-slate-600">Perfect match with market averages.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cost breakdown Pie chart */}
                <CostBreakdown baseRent={rentAsked} deposit={deposit} brokerage={brokerage} />
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Houses the CommuteWidget */}
          <div className="flex flex-col gap-6 w-full">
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
          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500 mt-auto shadow-inner">
        <p>&copy; {new Date().getFullYear()} RentRelief Navigator. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
