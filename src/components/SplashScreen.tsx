import React, {useEffect, useState} from 'react';
import {BrandLogo} from './BrandLogo';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({onDone}) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setFading(true), 600);
    const t2 = window.setTimeout(() => onDone(), 980);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      id="splash"
      aria-label="Memuat SlidePulse Studio"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-4 bg-[#0F1117] px-6 transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <BrandLogo size="lg" />
      <p className="text-sm font-semibold text-[#A6AFC4] text-center">
        Kreator, Distribusi Multi-Platform &amp; Dompet PJP
      </p>
      <div className="w-44 h-2 rounded-full bg-[#171A23] border border-[#2E3446] overflow-hidden mt-2">
        <div
          className="h-full bg-gradient-to-r from-[#5B8DEF] to-[#38BDF8] transition-all duration-500 ease-out"
          style={{width: fading ? '100%' : '68%'}}
        />
      </div>
    </div>
  );
};
