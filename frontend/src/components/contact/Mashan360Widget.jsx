import React, { useState } from 'react';
import { MessageSquare, Send, CheckCircle2, ExternalLink } from 'lucide-react';
import { api } from '../../api/axiosClient';

export const Mashan360Widget = () => {
  const [topic, setTopic] = useState('בירור פקודה / תורה');
  const [unitName, setUnitName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      const created = await api.crud.create('inquiries', {
        topic,
        unit_name: unitName.trim(),
        full_name: fullName.trim(),
        phone: phone.trim(),
        message: message.trim(),
      });
      setSubmittedTicket({
        id: created.uuid ? `M360-${created.uuid.slice(0, 6).toUpperCase()}` : 'M360-2026',
        topic,
        fullName: fullName.trim(),
      });
      setUnitName('');
      setFullName('');
      setPhone('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
      dir="rtl"
      aria-label="פנייה למרכז משא״ן 360"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Right Column: Official Mashan 360 Intro & Direct WhatsApp */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#c9a24a]/20 border border-[#c9a24a]/50 flex items-center justify-center text-[#e2c27a]">
              <MessageSquare className="w-6 h-6" />
            </div>

            <div>
              <span className="text-xs font-bold text-[#e2c27a] block mb-1">
                מוקד השירות והמענה החילי
              </span>
              <h2 className="text-2xl sm:text-3xl font-black font-serif text-white">
                פנייה למרכז משא״ן 360
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              יש לכם שאלה על פקודה או נוהל, תקלה שלא מצאתם לה מענה, מסמך חסר או הצעה לשיפור?
              צוות מרכז משא״ן 360 מרכז את כלל הפניות ומעניק מענה ישיר ומהיר לסגלי החיל ולמשרתים.
            </p>

            <div className="pt-2 space-y-2 text-xs text-slate-200">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>שעות פעילות המוקד:</span>
                <b className="font-mono tabular-nums text-[#e2c27a]">07:30 – 21:00</b>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>מוקד חירום ותקלות תוב״ם:</span>
                <b className="font-mono tabular-nums text-[#e2c27a]">24/7 · *0143</b>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <a
              href="https://wa.me/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#e2c27a] to-[#c9a24a] hover:brightness-105 text-[#0f1c3c] font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <span>פתיחת פנייה מהירה בוואטסאפ 360</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Left Column: Direct Structured Inquiry Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-white">
          <h3 className="text-lg font-black text-[#0f1c3c] font-serif mb-1">
            טופס פנייה מקוון למרכז משא״ן 360
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            מלאו את פרטי הפנייה והיא תועבר ישירות לנציג המקצועי הרלוונטי במרכז משא״ן 360.
          </p>

          {submittedTicket ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h4 className="text-base font-black text-emerald-900">
                הפנייה למרכז משא״ן 360 נקלטה בהצלחה!
              </h4>
              <p className="text-xs text-emerald-800">
                תודה {submittedTicket.fullName}, הפנייה בנושא "{submittedTicket.topic}" הועברה לטיפול המוקד.
              </p>
              <div className="inline-block px-4 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-mono font-bold text-emerald-900 tabular-nums">
                מספר פנייה: {submittedTicket.id}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="mt-2 px-5 py-2 bg-[#0f1c3c] text-[#e2c27a] font-bold rounded-xl text-xs cursor-pointer"
                >
                  שליחת פנייה נוספת
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">נושא הפנייה *</label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-xl p-2.5 outline-none font-semibold text-[#0f1c3c]"
                  >
                    <option value="בירור פקודה / תורה">בירור פקודה / תורה</option>
                    <option value="תקלה במערכת (דו״ח 1 / שחר)">תקלה במערכת (דו״ח 1 / שחר)</option>
                    <option value="מילואים וצווי 8">מילואים וצווי 8</option>
                    <option value="ת״ש וטיפול בפרט">ת״ש וטיפול בפרט</option>
                    <option value="בקשת מסמך / הדרכה חסרה">בקשת מסמך / הדרכה חסרה</option>
                    <option value="הצעה לשיפור המערכת">הצעה לשיפור המערכת</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">יחידה / פיקוד</label>
                  <input
                    type="text"
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    placeholder="למשל: גדוד 12 / חטיבה 300"
                    className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-xl p-2.5 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">שם מלא ודרגה *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="למשל: סרן יעל כהן"
                    className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-xl p-2.5 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">טלפון לחזרה</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05X-XXXXXXX"
                    className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-xl p-2.5 outline-none font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">תוכן הפנייה *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="פרטו את השאלה, התקלה או ההצעה..."
                  className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-xl p-2.5 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] font-black rounded-xl border border-[#c9a24a] shadow-sm cursor-pointer inline-flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'שולח פנייה...' : 'שלח פנייה למרכז 360'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
