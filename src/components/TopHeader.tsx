import React from 'react';
import {Bell} from 'lucide-react';
import {BrandLogo} from './BrandLogo';
import type {CreatorProfile} from '../types/studio';

interface TopHeaderProps {
  profile: CreatorProfile;
  unreadCount: number;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
  onGoHome: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  profile,
  unreadCount,
  onOpenNotifications,
  onOpenProfile,
  onGoHome,
}) => {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2.5 border-b border-[#2E3446] bg-[#0F1117]/95 backdrop-blur-md px-3.5 py-2 lg:px-6">
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center cursor-pointer bg-transparent border-none p-0 shrink-0 min-w-0"
        aria-label="SlidePulse Studio Beranda"
      >
        <BrandLogo size="sm" />
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label={`Notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ''}`}
          className="relative grid h-11 w-11 place-items-center rounded-[14px] border border-[#2E3446] bg-[#171A23] text-[#F3F5FA] cursor-pointer hover:border-[#5B8DEF] active:scale-95 transition"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 grid min-w-[20px] h-5 place-items-center rounded-full border-2 border-[#0F1117] bg-[#3B6FE0] px-1 text-[11px] font-extrabold text-white tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Buka profil kreator"
          className="h-11 w-11 rounded-full border-[2.5px] border-[#38BDF8] bg-[#202431] overflow-hidden cursor-pointer shrink-0 active:scale-95 transition p-0"
        >
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </button>
      </div>
    </header>
  );
};
