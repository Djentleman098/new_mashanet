import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { GenericDocumentBrowser } from '../components/common/GenericDocumentBrowser';

export const BikoretPage = () => {
  return (
    <GenericDocumentBrowser
      screenId="screen_bikoret"
      title="ענף ביקורת אכ״א – סיכומי ביקורות וציונים"
      subtitle="מדרג ציונים וסיכומים לפי פיקודים, אוגדות ויחידות (טבלאות assessments, units, documents)"
      icon={<ShieldCheck className="w-6 h-6 text-[#125488]" />}
      badgeBgColor="bg-amber-100"
      badgeTextColor="text-amber-800"
    />
  );
};
