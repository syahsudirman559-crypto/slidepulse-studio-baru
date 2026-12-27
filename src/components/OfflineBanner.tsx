import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl border border-[#38BDF8] bg-[#171A23] px-4 py-2.5 text-xs font-extrabold text-white shadow-lg whitespace-nowrap"
    >
      <WifiOff className="h-4 w-4 text-[#38BDF8]" />
      <span>Mode Offline — Data tersimpan lokal digunakan</span>
    </div>
  );
};
