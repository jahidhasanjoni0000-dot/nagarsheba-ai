import type { ComplaintStatus, UrgencyLevel } from '../types/complaint';

const URGENCY_STYLES: Record<UrgencyLevel, string> = {
  Critical: 'bg-red-50 text-red-700 border-red-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Moderate: 'bg-sky-50 text-sky-700 border-sky-200',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 ${URGENCY_STYLES[level]}`}
    >
      {level === 'Critical' && (
        <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" aria-hidden="true" />
      )}
      {level}
    </span>
  );
}

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  'Team Dispatched': 'bg-teal-50 text-[#0F766E] border-teal-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
