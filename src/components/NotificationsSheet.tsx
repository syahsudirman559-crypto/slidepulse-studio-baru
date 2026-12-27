import React from 'react';
import {X, CheckCheck} from 'lucide-react';
import type {AppNotification, MainTab} from '../types/studio';

interface NotificationsSheetProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectNotification: (notif: AppNotification) => void;
  onNavigate: (tab: MainTab) => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onSelectNotification,
  onNavigate,
}) => {
  if (!open) return null;

  const handleClick = (notif: AppNotification) => {
    onSelectNotification(notif);
    if (notif.targetTab) {
      onNavigate(notif.targetTab);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#090B0F]/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] max-h-[82vh] overflow-y-auto rounded-t-[24px] border-t-2 border-[#5B8DEF] bg-[#0F1117] px-4 pt-4 pb-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#2E3446]" aria-hidden="true" />

        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#2E3446]">
          <h2 id="notif-sheet-title" className="text-lg font-extrabold text-white">
            Notifikasi
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] inline-flex items-center gap-1 rounded-[10px] border border-[#2E3446] bg-[#171A23] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
            >
              <CheckCheck className="h-4 w-4 text-[#38BDF8]" />
              Tandai Dibaca
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#171A23] text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {notifications.length === 0 ? (
            <p className="text-sm text-[#A6AFC4] text-center py-6">
              Belum ada notifikasi baru.
            </p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => handleClick(n)}
                className={`w-full text-left rounded-[16px] border p-3.5 cursor-pointer transition ${
                  n.read
                    ? 'border-[#2E3446] bg-[#13161E] text-[#A6AFC4]'
                    : 'border-[#5B8DEF]/60 bg-[#171A23] text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold">{n.title}</p>
                  {!n.read && (
                    <span className="text-[11px] font-extrabold text-[#38BDF8] shrink-0">
                      Baru
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[#A6AFC4] mt-1 leading-relaxed">
                  {n.body}
                </p>
                <p className="text-[11px] font-semibold text-[#A6AFC4]/75 mt-1.5">{n.time}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
