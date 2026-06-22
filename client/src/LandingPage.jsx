import React from 'react';
import { Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AnimatedHeading from './AnimatedHeading.jsx';
import FadeIn from './FadeIn.jsx';

export default function LandingPage() {
  const navigate = useNavigate();

  const handleStartCheck = () => {
    navigate('/import');
  };

  return (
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
            <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={handleStartCheck}>
              Analyzer
            </span>
            <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={handleStartCheck}>
              Commute
            </span>
            <span className="flex items-center gap-1 font-medium hover:text-gray-300 transition-colors cursor-pointer" onClick={handleStartCheck}>
              Safety
            </span>
          </div>
          <button 
            onClick={handleStartCheck}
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
                  onClick={handleStartCheck}
                  className="bg-white text-black px-8 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  Start a Check
                </button>
                <button 
                  onClick={handleStartCheck}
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
  );
}
