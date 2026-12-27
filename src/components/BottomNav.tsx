import React from 'react';
import {Home, Clapperboard, Rocket, Briefcase, Wallet} from 'lucide-react';
import type {MainTab} from '../types/studio';

interface BottomNavProps {
  activeTab: MainTab;
  isLive: boolean;
  onSelectTab: (tab: MainTab) => void;
}

const NAV_ITEMS: {id: MainTab; label: string; Icon: React.FC<{className?: string}>}[] = [
  {id: 'home', label: 'Beranda', Icon: Home},
  {id: 'studio', label: 'Studio', Icon: Clapperboard},
  {id: 'publish', label: 'Distribusi', Icon: Rocket},
  {id: 'brand', label: 'Brand', Icon: Briefcase},
  {id: 'wallet', label: 'Dompet', Icon: Wallet},
];

export const BottomNav: React.FC<BottomNavProps> = ({activeTab, isLive, onSelectTab}) => {
  return (
    <>
      {/* Mobile fixed bottom navigation (5 tabs) */}
      <nav
        aria-label="Navigasi utama"
        className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 grid grid-cols-5 gap-1 border-t border-[#2E3446] bg-[#0F1117]/95 backdrop-blur-md px-1.5 pt-1.5 nav-pb-safe"
      >
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const active = activeTab === id || (id === 'publish' && activeTab === 'live');
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-[14px] px-1 py-1.5 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                active
                  ? 'bg-[#3B6FE0] text-white'
                  : 'bg-transparent text-[#A6AFC4] hover:bg-[#171A23] hover:text-white'
              }`}
            >
              <Icon className="h-[21px] w-[21px] shrink-0" />
              <span>{label}</span>
              {id === 'publish' && isLive && (
                <span className="absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full bg-[#38BDF8] border border-[#0F1117]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop left rail navigation */}
      <aside
        aria-label="Navigasi desktop"
        className="hidden lg:flex flex-col gap-2 w-60 shrink-0 sticky top-[76px] self-start h-[calc(100vh-96px)] p-4 rounded-[20px] border border-[#2E3446] bg-[#171A23]"
      >
        <p className="text-xs font-bold text-[#A6AFC4] px-3 pb-1">Menu Studio</p>
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const active = activeTab === id || (id === 'publish' && activeTab === 'live');
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center justify-between gap-3 min-h-[48px] rounded-[14px] px-3.5 text-sm font-extrabold cursor-pointer transition whitespace-nowrap ${
                active
                  ? 'bg-[#3B6FE0] text-white'
                  : 'bg-transparent text-[#A6AFC4] hover:bg-[#202431] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </span>
              {id === 'publish' && isLive && (
                <span className="text-[11px] font-extrabold bg-[#38BDF8] text-[#0F1117] px-2 py-0.5 rounded-full">
                  Live
                </span>
              )}
            </button>
          );
        })}

        <div className="mt-auto pt-4 border-t border-[#2E3446]">
          <button
            type="button"
            onClick={() => onSelectTab('live')}
            className={`w-full min-h-[46px] rounded-[12px] px-3.5 text-sm font-extrabold cursor-pointer transition ${
              activeTab === 'live'
                ? 'bg-[#38BDF8] text-[#0F1117]'
                : 'bg-[#202431] text-[#F3F5FA] border border-[#2E3446] hover:border-[#38BDF8]'
            }`}
          >
            {isLive ? 'Buka Live Aktif' : 'Masuk Live Studio'}
          </button>
        </div>
      </aside>
    </>
  );
};
