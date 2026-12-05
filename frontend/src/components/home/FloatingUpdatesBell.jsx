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
    className="fixed bottom-6 right-6 sm:bottom-10 sm:right-10 z-[99999] pointer-events-auto"
    dir="rtl"
  >
    {/* Updates Panel */}
    {isOpen && (
      <div
        className="
          absolute
          bottom-full
          right-0
          mb-4
          w-[320px]
          sm:w-[350px]
          max-w-[calc(100vw-48px)]
          shadow-2xl
          animate-in
          fade-in
          slide-in-from-bottom-3
          duration-200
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

    {/* Floating Bell Button */}
    <button
      type="button"
      onClick={() => setIsOpen((prev) => !prev)}
      className={`
        relative
        h-14 px-6
        sm:h-16 sm:px-8
        rounded-full
        bg-gradient-to-br
        from-[#1b2557]
        via-[#15234e]
        to-[#0f1c3c]
        hover:from-[#243577]
        hover:to-[#172a59]
        text-[#e2c27a]
        border-2
        border-[#c9a24a]
        shadow-[0_8px_28px_rgba(15,28,60,0.65)]
        flex
        items-center
        justify-center
        cursor-pointer
        transition-all
        hover:scale-105
        active:scale-95
        group
        ${!isOpen ? 'animate-bounce' : ''}
      `}
      style={{ animationDuration: '2.5s' }}
      title="מרכז העדכונים"
      aria-label="מרכז העדכונים"
      aria-expanded={isOpen}
    >
      <span className="relative">
        <Bell
          className="
            w-6 h-6
            sm:w-7 sm:h-7
            group-hover:rotate-12
            transition-transform
          "
        />

        {updatesCount > 0 ? (
          <span
            className="
              absolute -top-3 -right-3
              min-w-[22px] h-[22px]
              px-1 rounded-full
              bg-red-600 text-white
              font-black text-[11px]
              flex items-center justify-center
              border-2 border-[#0f1c3c]
              shadow-md tabular-nums
            "
          >
            {updatesCount}
          </span>
        ) : (
          <span
            className="
              absolute -top-1 -right-1
              w-3 h-3 rounded-full
              bg-[#c9a24a]
              border border-[#0f1c3c]
            "
          />
        )}
      </span>
    </button>
  </div>
);

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
};
