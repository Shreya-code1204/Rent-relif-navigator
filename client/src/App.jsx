import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './LandingPage.jsx';
import ImportPage from './ImportPage.jsx';
import ResultsPage from './ResultsPage.jsx';

function App() {
  return (
    <BrowserRouter>
      <div className="bg-slate-950 text-slate-200 flex flex-col font-sans relative w-full overflow-x-hidden min-h-screen">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/results" element={<ResultsPage />} />
        </Routes>
        
        {/* Footer */}
        <footer className="bg-slate-950 border-t border-slate-800 py-8 text-center text-xs text-slate-500 relative z-20">
          <p>&copy; {new Date().getFullYear()} RentRelief Navigator. All rights reserved.</p>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
