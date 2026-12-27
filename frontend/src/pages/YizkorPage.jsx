import { DeferredImage } from '../components/common/DeferredImage';
import React, { useState } from 'react';
import { Flame, Download, Eye, Maximize2 } from 'lucide-react';

export const YizkorPage = () => {
  // נתיבים לקובצי יזכור החייליים בתיקיית assets/moreshet
  const yizkorVideoPath = '/assets/moreshet/yizkor_wall.mp4';
  const yizkorImagePath = '/assets/moreshet/yizkor_wall.jpg';

  const [hasVideo, setHasVideo] = useState(true);
  const [hasImage, setHasImage] = useState(true);

  return (
    <div className="yizkor-page min-h-[82vh] w-full bg-[#070b18] text-white flex flex-col justify-between" dir="rtl">
      {/* Top Banner */}
      <div className="p-4 sm:p-6 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-10 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold font-serif text-white">
              יזכור — חיל משאבי האנוש
            </h1>
            <p className="text-xs text-amber-200/80 font-serif">
              לזכרם ולכבודם של חללי ונופלי חיל משאבי האנוש
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasVideo ? (
            <a
              href={yizkorVideoPath}
              download="סרטון_ההנצחה_יזכור_משאן.mp4"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e2c27a] text-[#0f1c3c] hover:bg-[#c9a24a] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">הורדת סרטון</span>
            </a>
          ) : hasImage ? (
            <a
              href={yizkorImagePath}
              download="לוח_ההנצחה_יזכור_משאן.jpg"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e2c27a] text-[#0f1c3c] hover:bg-[#c9a24a] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">הורדת תמונה</span>
            </a>
          ) : null}
        </div>
      </div>

      {/* Main Full-Screen Wall Display */}
      <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden bg-black">
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
          {hasVideo ? (
            <video
              src={yizkorVideoPath}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-contain select-none"
              onError={() => {
                // במידה וסרטון הוידאו אינו זמין, מעבר אוטומטי לתמונה
                setHasVideo(false);
              }}
            >
              <source src="/assets/moreshet/yizkor_wall.mp4" type="video/mp4" />
              <source src="/assets/moreshet/yizkor_video.mp4" type="video/mp4" />
            </video>
          ) : hasImage ? (
            <DeferredImage
              src={yizkorImagePath}
              alt="יזכור - חיל משאבי האנוש"
              className="w-full h-full object-contain select-none"
              onError={() => {
                // תצוגת ברירת מחדל מכובדת אם טרם הועתק קובץ
                setHasImage(false);
              }}
            />
          ) : (
            <div
              id="yizkor-fallback"
              className="flex flex-col items-center justify-center text-center p-8 space-y-4"
            >
              <h2 className="text-2xl sm:text-3xl font-bold font-serif text-amber-100">
                לזכרם של חללי חיל משאבי האנוש
              </h2>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
