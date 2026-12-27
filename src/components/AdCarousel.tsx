import React, {useEffect, useRef, useState} from 'react';
import type {AdPromo, MainTab} from '../types/studio';

interface AdCarouselProps {
  ads: AdPromo[];
  onNavigate: (tab: MainTab) => void;
}

export const AdCarousel: React.FC<AdCarouselProps> = ({ads, onNavigate}) => {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % ads.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [ads.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (startX.current === null) return;
    const diff = startX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        setIndex((prev) => (prev + 1) % ads.length);
      } else {
        setIndex((prev) => (prev - 1 + ads.length) % ads.length);
      }
    }
    startX.current = null;
  };

  return (
    <section aria-label="Sorotan dan promo kreator" className="mb-4">
      <div
        className="overflow-hidden rounded-[20px] border border-[#2E3446] touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{transform: `translateX(-${index * 100}%)`}}
        >
          {ads.map((ad) => {
            const isMint = ad.variant === 'lime';
            const isDark = ad.variant === 'navy';
            return (
              <div
                key={ad.id}
                className={`min-w-full flex items-center justify-between gap-3 px-4 py-4 sm:px-5 ${
                  isMint
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : isDark
                      ? 'bg-[#202431] text-[#F3F5FA]'
                      : 'bg-gradient-to-br from-[#5B8DEF] via-[#6366F1] to-[#8B7CF6] text-white'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-xs font-extrabold mb-1 ${
                      isMint ? 'text-[#0F1117]/80' : 'text-[#38BDF8]'
                    }`}
                  >
                    {ad.tag}
                  </p>
                  <h2 className="text-base sm:text-lg font-extrabold leading-tight mb-0.5 text-balance">
                    {ad.title}
                  </h2>
                  <p
                    className={`text-[13px] font-semibold leading-snug ${
                      isMint ? 'text-[#0F1117]/85' : 'text-white/90'
                    }`}
                  >
                    {ad.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(ad.targetTab)}
                  className={`shrink-0 min-h-[44px] rounded-[12px] px-3.5 text-[13px] font-extrabold cursor-pointer whitespace-nowrap active:scale-95 transition ${
                    isMint
                      ? 'bg-[#0F1117] text-[#38BDF8] hover:bg-[#171A23]'
                      : 'bg-[#0F1117]/85 text-white hover:bg-[#0F1117]'
                  }`}
                >
                  {ad.ctaLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-2.5" role="tablist" aria-label="Pilih slide promo">
        {ads.map((ad, i) => (
          <button
            key={ad.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Slide promo ${i + 1}: ${ad.title}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full border-none cursor-pointer transition-all ${
              i === index ? 'w-7 bg-[#5B8DEF]' : 'w-2 bg-[#2E3446] hover:bg-[#434C66]'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
