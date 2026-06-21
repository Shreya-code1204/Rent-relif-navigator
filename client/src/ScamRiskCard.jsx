import { ShieldCheck, CircleAlert, CheckCircle2 } from 'lucide-react';

export default function ScamRiskCard({ result, loading, error, onAnalyze, listingText, setListingText }) {
  const getRiskColor = (riskLevel) => {
    if (riskLevel === 'Low') return 'text-emerald-400 border-emerald-250 bg-emerald-500/10';
    if (riskLevel === 'Medium') return 'text-amber-400 border-amber-500/20 bg-amber-500/10';
    return 'text-rose-400 border-rose-250 bg-rose-500/10';
  };

  const getRiskIcon = (riskLevel) => {
    if (riskLevel === 'Low') return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
    if (riskLevel === 'Medium') return <CircleAlert className="w-5 h-5 text-amber-600" />;
    return <CircleAlert className="w-5 h-5 text-rose-600" />;
  };

  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-md p-6 md:p-8 shadow-md w-full">
      <div className="flex items-center gap-2 mb-6">
        <div className="p-1.5 bg-blue-500/10 border border-blue-100 rounded-md text-blue-600">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Scam Detection</h2>
          <p className="text-xs text-slate-500 font-medium">Analyze listing text for red flags and common scams.</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500">Listing Description</label>
          <textarea
            rows={4}
            value={listingText}
            onChange={(e) => setListingText(e.target.value)}
            placeholder="Paste the description of the rental listing here..."
            className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 rounded-md py-2.5 px-3 text-slate-200 placeholder-slate-400 focus:outline-none transition-all duration-300 text-sm resize-none"
          />
        </div>

        <button
          onClick={onAnalyze}
          disabled={loading || !listingText.trim()}
          className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-md transition-all duration-200 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Analyzing Risk...' : 'Check for Scams'}
        </button>

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-md text-rose-400 text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className={`mt-6 p-4 rounded-md border ${getRiskColor(result.risk_level)} animate-in fade-in duration-300`}>
            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5">
                {getRiskIcon(result.risk_level)}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold">Risk Level: {result.risk_level}</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/60 shadow-sm border border-black/5">
                    Score: {result.score}/100
                  </span>
                </div>
                
                <p className="text-xs opacity-90 leading-relaxed">
                  Our rule engine scored this listing at {result.rule_score}/100 based on keyword detection and rent comparison.
                </p>
                
                {result.used_llm_fallback && (
                  <p className="text-xs opacity-90 leading-relaxed mt-2 font-medium bg-slate-900/40 p-2 rounded border border-black/5">
                    <span className="mr-1">🤖 AI Analysis:</span> {result.llm_analysis}
                  </p>
                )}

                {result.is_mock_data && (
                  <p className="text-[10px] uppercase font-bold text-amber-400/80 tracking-wider mt-3 pt-2 border-t border-amber-200/50">
                    ⚠️ Missing AI configuration, used fallback mock
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
