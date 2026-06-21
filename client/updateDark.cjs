const fs = require('fs');

const files = [
  'src/CommuteWidget.jsx',
  'src/CostBreakdown.jsx',
  'src/ScamRiskCard.jsx',
  'src/App.jsx', // Do a generic pass on App.jsx too, just in case
];

const replacements = [
  { from: /\bbg-white\b/g, to: 'bg-slate-900' },
  { from: /\bbg-slate-50\b/g, to: 'bg-slate-800' },
  { from: /\bbg-slate-100\b/g, to: 'bg-slate-800/50' },
  { from: /\bborder-slate-200\b/g, to: 'border-slate-700' },
  { from: /\bborder-slate-100\b/g, to: 'border-slate-800' },
  { from: /\btext-slate-900\b/g, to: 'text-white' },
  { from: /\btext-slate-800\b/g, to: 'text-slate-200' },
  { from: /\btext-slate-700\b/g, to: 'text-slate-300' },
  { from: /\btext-slate-600\b/g, to: 'text-slate-400' },
  { from: /\btext-slate-500\b/g, to: 'text-slate-400' },
  { from: /\btext-slate-400\b/g, to: 'text-slate-500' },
  { from: /\bbg-emerald-50\b/g, to: 'bg-emerald-500/10' },
  { from: /\bbg-rose-50\b/g, to: 'bg-rose-500/10' },
  { from: /\bbg-amber-50\b/g, to: 'bg-amber-500/10' },
  { from: /\bbg-blue-50\b/g, to: 'bg-blue-500/10' },
  { from: /\bborder-emerald-200\b/g, to: 'border-emerald-500/20' },
  { from: /\bborder-rose-200\b/g, to: 'border-rose-500/20' },
  { from: /\bborder-amber-250\b/g, to: 'border-amber-500/20' },
  { from: /\bborder-blue-200\b/g, to: 'border-blue-500/20' },
  { from: /\btext-emerald-700\b/g, to: 'text-emerald-400' },
  { from: /\btext-emerald-800\b/g, to: 'text-emerald-400' },
  { from: /\btext-rose-700\b/g, to: 'text-rose-400' },
  { from: /\btext-rose-800\b/g, to: 'text-rose-400' },
  { from: /\btext-amber-700\b/g, to: 'text-amber-400' },
  { from: /\btext-amber-800\b/g, to: 'text-amber-400' },
  { from: /\btext-blue-800\b/g, to: 'text-blue-400' },
  { from: /\btext-blue-900\b/g, to: 'text-white' },
];

for (const file of files) {
  if (fs.existsSync(file)) {
    let code = fs.readFileSync(file, 'utf8');
    for (const rule of replacements) {
      code = code.replace(rule.from, rule.to);
    }
    fs.writeFileSync(file, code);
    console.log(`Updated dark mode classes in ${file}`);
  }
}
