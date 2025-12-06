import React, { useState, useEffect } from 'react';
import { AppState, Season, SeasonStatus, Team, Match } from './types';
import { generateSchedule, calculateStandings } from './utils/leagueLogic';
import SeasonSetup from './components/SeasonSetup';
import Standings from './components/Standings';
import MatchList from './components/MatchList';
import History from './components/History';
import { Trophy, List, Calendar, Settings, History as HistoryIcon, Star } from 'lucide-react';

const STORAGE_KEY = 'football_league_app_v1';

// Custom Avatar Component (Inline SVG)
const LegendaryAvatar = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="skinGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f5d0b0" />
        <stop offset="100%" stopColor="#eac09a" />
      </linearGradient>
    </defs>
    
    {/* Background/Body */}
    <rect width="200" height="200" fill="#2c3e50" />
    <path d="M100 120 C 60 120, 40 180, 40 200 L 160 200 C 160 180, 140 120, 100 120" fill="#34495e" />
    
    {/* Face */}
    <ellipse cx="100" cy="90" rx="55" ry="70" fill="url(#skinGradient)" />
    
    {/* Hair */}
    <path d="M45 70 C 40 40, 60 10, 100 10 C 140 10, 160 40, 155 70 C 155 50, 140 20, 100 20 C 60 20, 45 50, 45 70" fill="#2c1b18" />
    <path d="M45 70 C 45 80, 45 90, 48 90 L 48 70 Z" fill="#2c1b18" />

    {/* Ears */}
    <circle cx="45" cy="95" r="8" fill="#eac09a" />
    <circle cx="155" cy="95" r="8" fill="#eac09a" />

    {/* Eyes */}
    <ellipse cx="80" cy="85" rx="6" ry="4" fill="#2c1b18" />
    <ellipse cx="120" cy="85" rx="6" ry="4" fill="#2c1b18" />

    {/* Glasses */}
    <path d="M60 85 C 60 70, 90 70, 90 85 C 90 100, 60 100, 60 85 Z" fill="none" stroke="#d4af37" strokeWidth="3" />
    <path d="M110 85 C 110 70, 140 70, 140 85 C 140 100, 110 100, 110 85 Z" fill="none" stroke="#d4af37" strokeWidth="3" />
    <line x1="90" y1="85" x2="110" y2="85" stroke="#d4af37" strokeWidth="3" />
    <line x1="45" y1="85" x2="60" y2="85" stroke="#d4af37" strokeWidth="2" />
    <line x1="140" y1="85" x2="155" y2="85" stroke="#d4af37" strokeWidth="2" />

    {/* Nose */}
    <path d="M100 90 L 95 105 L 105 105 Z" fill="#d4a780" />

    {/* Mustache */}
    <path d="M85 110 Q 100 105, 115 110 Q 115 118, 100 115 Q 85 118, 85 110" fill="#2c1b18" />

    {/* Goatee */}
    <path d="M95 125 L 105 125 L 100 135 Z" fill="#2c1b18" />

    {/* Mouth */}
    <path d="M90 120 Q 100 123, 110 120" fill="none" stroke="#b06c58" strokeWidth="2" opacity="0.5" />
  </svg>
);

const App: React.FC = () => {
  // Intro State
  const [showSplash, setShowSplash] = useState(true);

  // Navigation State
  const [activeTab, setActiveTab] = useState<'standings' | 'matches' | 'history' | 'setup'>('setup');
  
  // Data State
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : { currentSeason: null, history: [] };
  });

  // Handle Splash Screen
  useEffect(() => {
    const timer = setTimeout(() => {
        setShowSplash(false);
    }, 10000); // 10 Seconds duration
    return () => clearTimeout(timer);
  }, []);

  // Persistence
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Actions
  const startNewSeason = (teams: Team[]) => {
    const matches = generateSchedule(teams);
    const newSeason: Season = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      teams: teams,
      matches: matches,
      status: SeasonStatus.ACTIVE
    };
    
    setState(prev => ({
      ...prev,
      currentSeason: newSeason
    }));
    setActiveTab('standings');
  };

  const updateMatchScore = (matchId: string, homeScore: number, awayScore: number) => {
    if (!state.currentSeason) return;

    const updatedMatches = state.currentSeason.matches.map(m => {
      if (m.id === matchId) {
        // Just update the score, DO NOT finish the match automatically
        return { ...m, homeScore, awayScore }; 
      }
      return m;
    });

    // We recalculate standings immediately to show "Live" preview if needed,
    // but the calculateStandings function only counts matches where isPlayed is true.
    // So this just updates the state with new scores.
    setState(prev => ({
      ...prev,
      currentSeason: {
        ...prev.currentSeason!,
        matches: updatedMatches
      }
    }));
  };

  const toggleMatchStatus = (matchId: string, isPlayed: boolean) => {
    if (!state.currentSeason) return;

    const updatedMatches = state.currentSeason.matches.map(m => {
        if (m.id === matchId) {
            // Ensure scores are initialized to 0 if they were null when finishing
            const h = m.homeScore ?? 0;
            const a = m.awayScore ?? 0;
            return { ...m, isPlayed: isPlayed, homeScore: h, awayScore: a };
        }
        return m;
    });

    // Now recalculate standings because isPlayed changed
    const updatedTeams = calculateStandings(state.currentSeason.teams, updatedMatches);

    setState(prev => ({
        ...prev,
        currentSeason: {
            ...prev.currentSeason!,
            matches: updatedMatches,
            teams: updatedTeams
        }
    }));
  };

  const endSeason = () => {
    if (!state.currentSeason) return;

    // Find winner (first in sorted teams)
    const winner = state.currentSeason.teams[0];
    
    const completedSeason: Season = {
        ...state.currentSeason,
        status: SeasonStatus.COMPLETED,
        winnerTeamId: winner.id
    };

    setState(prev => ({
      currentSeason: null,
      history: [...prev.history, completedSeason]
    }));
    setActiveTab('history');
  };

  const cancelSeason = () => {
      if(confirm('آیا از لغو لیگ فعلی اطمینان دارید؟ اطلاعات این دوره پاک خواهد شد.')) {
          setState(prev => ({ ...prev, currentSeason: null }));
          setActiveTab('setup');
      }
  };

  // View Routing
  const renderContent = () => {
    if (activeTab === 'history') {
      return <History seasons={state.history} />;
    }

    if (!state.currentSeason) {
      // Force setup if no active season and user tries to go to league pages
      if (activeTab !== 'setup' && activeTab !== 'history') {
        setActiveTab('setup');
        return null;
      }
      return <SeasonSetup onStartSeason={startNewSeason} />;
    }

    // Active Season Logic
    switch (activeTab) {
      case 'standings':
        return (
            <div className="relative">
                <Standings teams={state.currentSeason.teams} />
                <div className="fixed bottom-24 left-4 z-50">
                    <button 
                        onClick={endSeason}
                        className="bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-slate-900 font-black py-4 px-6 rounded-full shadow-[0_0_20px_rgba(245,158,11,0.4)] flex items-center gap-2 animate-bounce transition-all border border-amber-300"
                    >
                        <Trophy className="w-6 h-6" />
                        پایان فصل و جام قهرمانی
                    </button>
                </div>
            </div>
        );
      case 'matches':
        return <MatchList 
                  matches={state.currentSeason.matches} 
                  teams={state.currentSeason.teams} 
                  onUpdateScore={updateMatchScore} 
                  onToggleStatus={toggleMatchStatus}
               />;
      case 'setup':
        return (
            <div className="p-4 flex flex-col justify-center items-center h-[70vh] text-center">
                <div className="bg-slate-800/50 p-8 rounded-full mb-6 ring-4 ring-slate-700/50">
                    <Settings className="w-16 h-16 text-slate-400 animate-spin-slow" />
                </div>
                <h2 className="text-2xl font-bold mb-3 text-white">لیگ در جریان است</h2>
                <p className="text-slate-400 mb-8 max-w-xs">شما نمی‌توانید در حین برگزاری لیگ، تنظیمات را تغییر دهید.</p>
                <button 
                    onClick={cancelSeason}
                    className="bg-red-500/10 text-red-400 border border-red-500/50 px-8 py-3 rounded-xl hover:bg-red-500/20 transition-all font-bold backdrop-blur-sm"
                >
                    لغو لیگ فعلی
                </button>
            </div>
        )
      default:
        return null;
    }
  };

  return (
    <>
      {/* Intro Overlay */}
      {showSplash && (
        <div 
            onClick={() => setShowSplash(false)}
            className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center cursor-pointer transition-opacity duration-1000"
        >
            <div className="relative mb-8 animate-[bounce_3s_infinite]">
                <div className="absolute inset-0 bg-emerald-500/30 blur-[60px] rounded-full animate-pulse"></div>
                <div className="w-40 h-40 bg-gradient-to-br from-slate-800 to-slate-900 rounded-full border-4 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.4)] flex items-center justify-center relative z-10 overflow-hidden">
                    <LegendaryAvatar />
                </div>
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-900 font-black text-xs px-3 py-1 rounded-full shadow-lg z-20 whitespace-nowrap">
                    Vahid Legendary
                </div>
            </div>
            
            <h1 className="text-4xl font-black text-white mb-4 animate-[slideUp_0.8s_ease-out] text-center px-4 leading-tight drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]">
                لیگ <span className="text-emerald-400 inline-block transform hover:scale-110 transition-transform">وحید</span><br/>اسطوره ای
            </h1>
            
            <div className="flex gap-2 text-emerald-400/80 items-center mt-4">
                <Star className="w-3 h-3 fill-emerald-400 animate-[spin_4s_linear_infinite]" />
                <span className="text-[10px] tracking-[0.3em] uppercase font-bold">The Legendary League</span>
                <Star className="w-3 h-3 fill-emerald-400 animate-[spin_4s_linear_infinite]" />
            </div>

            <div className="absolute bottom-10 text-slate-600 text-xs animate-pulse">
                برای ورود ضربه بزنید
            </div>
        </div>
      )}

      {/* Main Container with Rich Background */}
      <div className="min-h-screen bg-[#0f172a] text-slate-50 font-[Vazirmatn] max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-slate-800">
        
        {/* Background Effects */}
        <div className="fixed inset-0 max-w-md mx-auto z-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl -ml-16 -mb-16"></div>
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]"></div>
        </div>

        {/* Header */}
        <header className="bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 border-b border-slate-700/50 px-4 py-4 flex justify-between items-center shadow-lg">
          <h1 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-900/50 border border-emerald-400/30">
                  <Trophy size={18} />
              </div>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-200">
                  لیگ وحید اسطوره ای
              </span>
          </h1>
          {state.currentSeason && (
              <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)] animate-pulse">
                  درحال برگزاری
              </span>
          )}
        </header>

        {/* Main Content */}
        <main className="min-h-[calc(100vh-140px)] relative z-10">
          {renderContent()}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-slate-900/90 backdrop-blur-xl border-t border-slate-700/50 pb-safe z-50">
          <div className="flex justify-around items-center h-20 px-2">
            <button 
              onClick={() => setActiveTab('standings')}
              className={`flex flex-col items-center gap-1.5 w-full h-full justify-center transition-all ${activeTab === 'standings' ? 'text-emerald-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${activeTab === 'standings' ? 'bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : ''}`}>
                  <List className="w-6 h-6" strokeWidth={activeTab === 'standings' ? 2.5 : 2} />
              </div>
              <span className={`text-[10px] font-bold ${activeTab === 'standings' ? 'opacity-100' : 'opacity-70'}`}>جدول</span>
            </button>

            <button 
              onClick={() => setActiveTab('matches')}
              className={`flex flex-col items-center gap-1.5 w-full h-full justify-center transition-all ${activeTab === 'matches' ? 'text-emerald-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${activeTab === 'matches' ? 'bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : ''}`}>
                 <Calendar className="w-6 h-6" strokeWidth={activeTab === 'matches' ? 2.5 : 2} />
              </div>
              <span className={`text-[10px] font-bold ${activeTab === 'matches' ? 'opacity-100' : 'opacity-70'}`}>بازی‌ها</span>
            </button>

            <button 
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center gap-1.5 w-full h-full justify-center transition-all ${activeTab === 'history' ? 'text-emerald-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${activeTab === 'history' ? 'bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : ''}`}>
                  <HistoryIcon className="w-6 h-6" strokeWidth={activeTab === 'history' ? 2.5 : 2} />
              </div>
              <span className={`text-[10px] font-bold ${activeTab === 'history' ? 'opacity-100' : 'opacity-70'}`}>تاریخچه</span>
            </button>

            {!state.currentSeason && (
              <button 
                  onClick={() => setActiveTab('setup')}
                  className={`flex flex-col items-center gap-1.5 w-full h-full justify-center transition-all ${activeTab === 'setup' ? 'text-emerald-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
              >
                  <div className={`p-1.5 rounded-xl transition-all ${activeTab === 'setup' ? 'bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : ''}`}>
                      <Settings className="w-6 h-6" strokeWidth={activeTab === 'setup' ? 2.5 : 2} />
                  </div>
                  <span className={`text-[10px] font-bold ${activeTab === 'setup' ? 'opacity-100' : 'opacity-70'}`}>تنظیمات</span>
              </button>
            )}
          </div>
        </nav>
      </div>
    </>
  );
};

export default App;