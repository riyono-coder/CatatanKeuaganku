import React from 'react';
import { WifiOff, CloudOff } from 'lucide-react';
import { useOnlineStatus } from '../lib/pwa';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-slate-900/90 dark:bg-slate-800/95 text-amber-300 dark:text-amber-400 text-xs font-semibold shadow-lg backdrop-blur-xs border border-amber-500/30 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
      <span>Mode Offline — Catatan disimpan secara lokal</span>
    </div>
  );
};
