import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, detail, icon }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-teal-700">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {value}
      </div>
      {detail && <p className="mt-1 text-xs text-slate-500 tabular-nums">{detail}</p>}
    </div>
  );
}
