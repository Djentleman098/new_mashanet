import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Bell } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { UpdatesFeedWidget } from './UpdatesFeedWidget';

export const FloatingUpdatesBell = ({ onNavigate }) => {
  const [updatesCount, setUpdatesCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchCount = async () => {
      try {
        const res = await api.loader.loadScreen('screen_home');
        if (mounted && res.data?.updates) {
          setUpdatesCount(res.data.updates.length);
        } else if (mounted) {
          const direct = await api.crud.list('updates');
          if (mounted && Array.isArray(direct)) {
            setUpdatesCount(direct.length);
          }
        }
      } catch (e) {
        try {
          const direct = await api.crud.list('updates');
          if (mounted && Array.isArray(direct)) {
            setUpdatesCount(direct.length);
          }
        } catch (err) {}
      }
    };

    fetchCount();
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  const content = (
    <div
      className="fixed bottom-6 right-6 sm:bottom-8 right-8 z-[99999] pointer-events-auto"
      dir="rtl"
    >
      {/* Updates Panel */}
      {isOpen && (
        <div
          className="
            absolute
            bottom-full
            right-0
            mb-3
            w-[330px]
            sm:w-[360px]
            max-w-[calc(100vw-36px)]
            shadow-2xl
            animate-in
            fade-in
            slide-in-from-bottom-2
            duration-150
            rounded-2xl
            overflow-hidden
          "
        >
          <UpdatesFeedWidget
            activeContext={null}
            onNavigate={(v) => {
              setIsOpen(false);
              onNavigate?.(v);
            }}
            onClose={() => setIsOpen(false)}
          />
        </div>
      )}

      {/* Floating Bell Button - Anchored right, bouncing, wider with generous padding */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`
          relative
          px-5 py-3
          sm:px-6 sm:py-3.5
          rounded-full
          bg-[#0f1c3c]
          hover:bg-[#172a59]
          text-[#e2c27a]
          border-2 border-[#c9a24a]
          shadow-xl hover:shadow-2xl
          flex
          items-center
          gap-2.5 sm:gap-3
          cursor-pointer
          transition-all duration-200
          group
          ${!isOpen ? 'animate-bounce' : ''}
        `}
        title="מרכז העדכונים וההתראות"
        aria-label="מרכז העדכונים וההתראות"
        aria-expanded={isOpen}
      >
        <div className="relative shrink-0 flex items-center justify-center">
          <Bell className="w-5 h-5 text-[#e2c27a]" />
          {updatesCount > 0 ? (
            <span className="absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#0f1c3c]" />
          ) : (
            <span className="absolute -top-0.5 -end-0.5 w-2 h-2 rounded-full bg-[#c9a24a]" />
          )}
        </div>

        <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">
          מבזקים והתראות
        </span>

        {updatesCount > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-[#c9a24a] text-[#0f1c3c] font-black text-xs tabular-nums shadow-xs">
            <bdi dir="ltr">{updatesCount}</bdi>
          </span>
        )}
      </button>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
};
