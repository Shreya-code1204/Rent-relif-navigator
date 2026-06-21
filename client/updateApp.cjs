const fs = require('fs');

let code = fs.readFileSync('src/App.jsx', 'utf8');
code = code.replace(/import \{ HoverCard \} from '\.\/CardHoverEffect\.jsx';/g, "import { HoverEffect } from './ui/card-hover-effect';");

const topPartIndex = code.indexOf('          {/* URL Import Bar */}');
const bottomPartIndex = code.indexOf('        </main>');

if (topPartIndex !== -1 && bottomPartIndex !== -1) {
  const newMiddle = `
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
                      className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer text-sm"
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
                        <circle cx="48" cy="48" r="40" stroke="#334155" strokeWidth="7" fill="transparent" />
                        <circle
                          cx="48" cy="48" r="40"
                          stroke="currentColor" strokeWidth="7" fill="transparent"
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 - (analyzeResult.fair_rent_score / 100) * (2 * Math.PI * 40)}
                          strokeLinecap="round"
                          className={\`\${
                            analyzeResult.fair_rent_score >= 75 ? 'text-emerald-400' :
                            analyzeResult.fair_rent_score >= 50 ? 'text-amber-400' : 'text-rose-400'
                          } transition-all duration-1000 ease-out\`}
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
                        <span className={\`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide border \${
                          analyzeResult.fair_rent_score >= 75 ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10' :
                          analyzeResult.fair_rent_score >= 50 ? 'text-amber-400 border-amber-500/20 bg-amber-500/10' : 'text-rose-400 border-rose-500/20 bg-rose-500/10'
                        }\`}>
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
            }
          ]} />
`;
  code = code.substring(0, topPartIndex) + newMiddle + '\n' + code.substring(bottomPartIndex);
}

// Make the heading fully bold
code = code.replace(
  'text-2xl md:text-3xl font-semibold tracking-tight text-white',
  'text-2xl md:text-3xl font-extrabold tracking-tight text-white'
);

fs.writeFileSync('src/App.jsx', code);
console.log('App.jsx fully updated with dark mode and single col layout for URL bar');
