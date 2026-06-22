import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Sparkles, ArrowLeft, CircleAlert } from 'lucide-react';
import { AuroraBackground } from './ui/aurora-background.jsx';
import { Globe3D } from './ui/3d-globe.jsx';

const sampleMarkers = [
  { lat: 40.7128, lng: -74.006, src: "https://assets.aceternity.com/avatars/1.webp", label: "New York" },
  { lat: 51.5074, lng: -0.1278, src: "https://assets.aceternity.com/avatars/2.webp", label: "London" },
  { lat: 35.6762, lng: 139.6503, src: "https://assets.aceternity.com/avatars/3.webp", label: "Tokyo" },
  { lat: -33.8688, lng: 151.2093, src: "https://assets.aceternity.com/avatars/4.webp", label: "Sydney" },
  { lat: 48.8566, lng: 2.3522, src: "https://assets.aceternity.com/avatars/5.webp", label: "Paris" },
  { lat: 28.6139, lng: 77.209, src: "https://assets.aceternity.com/avatars/6.webp", label: "New Delhi" },
];

export default function ImportPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [scrapingUrl, setScrapingUrl] = useState('');
  const [scraping, setScraping] = useState(false);
  const [scrapeError, setScrapeError] = useState(location.state?.error || '');

  const handleScrape = async (e) => {
    e.preventDefault();
    setScrapeError('');
    
    if (!scrapingUrl.trim()) {
      setScrapeError('Please paste a property listing URL first.');
      return;
    }

    setScraping(true);
    try {
      const response = await axios.post('/api/scrape', { url: scrapingUrl });
      const scrapedData = response.data;
      
      // Navigate to results page with the scraped data
      navigate('/results', { state: { scrapedData } });
      
    } catch (err) {
      console.error(err);
      setScrapeError('Connection to scrape service failed. Ensure the server is active.');
      setScraping(false);
    }
  };

  return (
    <AuroraBackground>
      <div className="absolute inset-0 overflow-y-auto z-10 w-full" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {/* Navigation Bar */}
        <div className="sticky top-0 z-50 px-6 py-4 backdrop-blur-md bg-slate-950/50 border-b border-white/10 w-full flex justify-between items-center">
          <Link to="/" className="text-white hover:text-gray-300 transition-colors flex items-center gap-2 text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <div className="text-white font-semibold">Import Property</div>
        </div>

        <main className="max-w-4xl mx-auto px-6 md:px-12 pb-20 pt-12 w-full flex flex-col gap-12">
          
          <div className="text-center">
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white mb-4">
              Analyze Any Listing Instantly
            </h2>
            <p className="text-slate-300 text-sm max-w-xl mx-auto">
              Paste a link from major property portals like 99acres, MagicBricks, or Housing.com. We'll automatically extract the details and calculate fair rent, scam risks, and commute.
            </p>
          </div>

          {/* URL Input Form — high z-index so it's always clickable */}
          <div className="liquid-glass border border-white/10 rounded-2xl p-6 md:p-8 relative z-30">
            <form onSubmit={handleScrape} className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row gap-4">
                <input
                  type="text"
                  value={scrapingUrl}
                  onChange={(e) => setScrapingUrl(e.target.value)}
                  placeholder="Paste property listing URL..."
                  className="flex-1 bg-slate-900 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl py-4 px-6 text-slate-200 placeholder-slate-500 focus:outline-none transition-all duration-300 text-base relative z-40"
                />
                <button
                  type="submit"
                  disabled={scraping}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed shadow-lg hover:shadow-blue-500/20 cursor-pointer shrink-0 min-w-[180px] relative z-40"
                >
                  {scraping ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Import Listing
                    </>
                  )}
                </button>
              </div>
              
              {scrapeError && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm flex items-center gap-2">
                  <CircleAlert className="w-5 h-5 text-rose-500 shrink-0" />
                  <span className="font-medium">{scrapeError}</span>
                </div>
              )}
            </form>
          </div>

          {/* Globe — pointer-events-none so it doesn't steal clicks from the form */}
          <div className="mt-4 pointer-events-none select-none relative z-0">
            <Globe3D
              markers={sampleMarkers}
              config={{
                showAtmosphere: true,
                atmosphereColor: "#4da6ff",
                atmosphereIntensity: 0.6,
                atmosphereBlur: 2,
                bumpScale: 3,
                autoRotateSpeed: 0.5,
                enableZoom: false,
                enablePan: false,
              }}
            />
          </div>

        </main>
      </div>
    </AuroraBackground>
  );
}
