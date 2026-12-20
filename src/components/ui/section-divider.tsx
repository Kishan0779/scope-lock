import React from 'react';

interface SectionDividerProps {
  label?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function SectionDivider({
  label,
  icon,
  className = '',
}: SectionDividerProps) {
  if (!label && !icon) {
    return (
      <div
        role="separator"
        className={`relative flex items-center py-1 ${className}`}
      >
        <div className="hairline-fade w-full" />
      </div>
    );
  }

  return (
    <div
      role="separator"
      className={`relative flex items-center gap-3 py-1 ${className}`}
    >
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#cfd9d4] to-[#cfd9d4]" />
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4e0] bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#465b55] shadow-[0_1px_2px_rgba(12,26,23,0.04)]">
        {icon}
        {label}
      </span>
      <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#cfd9d4] to-[#cfd9d4]" />
    </div>
  );
}
