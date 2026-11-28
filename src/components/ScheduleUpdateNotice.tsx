import React from 'react';
import { Info } from 'lucide-react';

interface ScheduleUpdateNoticeProps {
  className?: string;
}

export const ScheduleUpdateNotice: React.FC<ScheduleUpdateNoticeProps> = ({
  className = '',
}) => {
  return (
    <div
      role="status"
      className={`rounded-2xl border border-rose-200 bg-[#FFF1F5] px-4 py-3.5 sm:px-5 sm:py-4 flex items-start gap-3 text-left shadow-[0_2px_10px_rgba(216,27,96,0.05)] ${className}`}
    >
      <Info
        className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#D81B60] shrink-0 mt-0.5"
        strokeWidth={2.2}
        aria-hidden="true"
      />
      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
        <strong className="font-bold text-slate-900">Schedule Update in Progress:</strong>{' '}
        Timings for all Rajasthan routes have not been updated yet. We are working to add more routes soon—thank you for your patience.
      </p>
    </div>
  );
};
