import React, { useState } from 'react';
import { HRProvider, useHR } from './context/HRContext';
import TopBar from './components/TopBar';
import ToastContainer from './components/ToastContainer';
import HRDashboard from './components/hr/HRDashboard';
import GuardView from './components/guard/GuardView';

function HRSyncShell() {
  const { persona } = useHR();
  const [hrTab, setHrTab] = useState('overview');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar onSelectHRTab={setHrTab} />
      <main className="flex-1">
        {persona === 'hr' ? (
          <HRDashboard activeTab={hrTab} setActiveTab={setHrTab} />
        ) : (
          <GuardView />
        )}
      </main>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <HRProvider>
      <HRSyncShell />
    </HRProvider>
  );
}
