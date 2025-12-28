import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import ChatInterface from './components/ChatInterface';
import SpecsView from './components/SpecsView';
import MediaStudio from './components/MediaStudio';
import Visualization3D from './components/Visualization3D';
import { AppMode, Message, CabinetrySpecs } from './types';
import { CabinetEngine } from './services/manufacturingService';

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AppMode>(AppMode.CHAT);
  const [messages, setMessages] = useState<Message[]>([]);
  const [specs, setSpecs] = useState<CabinetrySpecs | null>(null);

  // CONSOLE TEST BENCH SETUP
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.CabinetEngine = CabinetEngine;
      console.log(
        "%c 🏗️ ENGINEERING ENGINE READY ", 
        "background: #f97316; color: #fff; padding: 4px; border-radius: 4px; font-weight: bold;"
      );
      console.log("Type `window.CabinetEngine.generateSidePanel(600, 870, 580)` to test logic.");
    }
  }, []);

  const handleSpecsGenerated = (newSpecs: CabinetrySpecs) => {
    setSpecs(newSpecs);
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans relative">
      {/* HELLO WORLD / SYSTEM ALIVE CHECK */}
      <div className="fixed top-0 left-0 w-full bg-emerald-500 text-slate-950 text-center text-xs font-bold py-1 z-50">
        HELLO WORLD: SYSTEM ACTIVE & ALIVE
      </div>

      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 pt-4">
        <div>
            <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-800">
            <svg className="w-8 h-8 text-brand-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <span className="hidden lg:block ml-3 font-bold text-lg tracking-tight">CabEngineer<span className="text-brand-orange">.ai</span></span>
            </div>

            <nav className="mt-6 flex flex-col gap-2 px-2">
            <NavButton 
                active={activeMode === AppMode.CHAT} 
                onClick={() => setActiveMode(AppMode.CHAT)} 
                icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>}
                label="Engineer Chat"
            />
            <NavButton 
                active={activeMode === AppMode.SPECS} 
                onClick={() => setActiveMode(AppMode.SPECS)} 
                icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
                label="Specs & BOM"
                notification={specs ? true : false}
            />
            <NavButton 
                active={activeMode === AppMode.VISUALIZER} 
                onClick={() => setActiveMode(AppMode.VISUALIZER)} 
                icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>}
                label="3D Visualizer"
                notification={specs ? true : false}
            />
            <NavButton 
                active={activeMode === AppMode.IMAGE_GEN} 
                onClick={() => setActiveMode(AppMode.IMAGE_GEN)} 
                icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
                label="Media Studio"
            />
            </nav>
        </div>
        
        <div className="p-4 border-t border-slate-800 hidden lg:block">
            <div className="text-xs text-slate-500">
                Powered by Gemini 3 Pro <br/> & Veo 3.1
            </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative pt-4">
        {activeMode === AppMode.CHAT && (
          <ChatInterface 
            messages={messages} 
            setMessages={setMessages} 
            onSpecsGenerated={handleSpecsGenerated} 
          />
        )}
        
        {activeMode === AppMode.SPECS && (
          specs ? <SpecsView specs={specs} /> : (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <svg className="w-16 h-16 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                <p>No specs generated yet.</p>
                <button onClick={() => setActiveMode(AppMode.CHAT)} className="mt-4 text-brand-blue hover:underline">Go to Chat</button>
            </div>
          )
        )}

        {/* Updated Visualizer Logic: Show Test Bench if no specs */}
        {activeMode === AppMode.VISUALIZER && (
           <Visualization3D specs={specs || { 
               project_meta: { client_name: "TEST_BENCH", scaling_method: "N/A", unit_system: "mm" },
               alerts: [],
               cabinets: [], // Empty cabinets trigger "Load Test" UI
               bill_of_materials_summary: { total_sheets_18mm: 0, hardware_cost_estimate: 0 }
           }} />
        )}

        {activeMode === AppMode.IMAGE_GEN && <MediaStudio />}
      </main>
    </div>
  );
};

// Nav Helper
const NavButton = ({ active, onClick, icon, label, notification }: any) => (
    <button 
        onClick={onClick}
        className={`relative w-full p-3 lg:px-4 lg:py-3 flex items-center justify-center lg:justify-start gap-3 transition-all ${
            active ? 'bg-slate-800 text-white border-l-4 border-brand-orange' : 'text-slate-400 hover:text-white hover:bg-slate-900'
        }`}
    >
        {icon}
        <span className="hidden lg:block font-medium">{label}</span>
        {notification && (
            <span className="absolute top-2 right-2 w-2 h-2 bg-brand-blue rounded-full"></span>
        )}
    </button>
);

const root = createRoot(document.getElementById('root')!);
root.render(<App />);

export default App;