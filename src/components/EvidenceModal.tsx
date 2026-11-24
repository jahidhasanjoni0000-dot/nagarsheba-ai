import { useEffect, useState } from 'react';
import { Building2, Clock, ImageOff, MapPin, Users, X } from 'lucide-react';
import type { ComplaintRecord } from '../types/complaint';
import { StatusBadge, UrgencyBadge } from './Badges';

interface EvidenceModalProps {
  complaint: ComplaintRecord | null;
  onClose: () => void;
}

export function EvidenceModal({ complaint, onClose }: EvidenceModalProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [complaint?.id, complaint?.image_url]);

  useEffect(() => {
    if (!complaint) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [complaint, onClose]);

  if (!complaint) return null;

  const hasValidImage = Boolean(complaint.image_url) && !imageError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
                {complaint.id}
              </span>
              <UrgencyBadge level={complaint.urgency_level} />
              <StatusBadge status={complaint.status} />
            </div>
            <h2
              id="evidence-modal-title"
              className="text-lg font-semibold text-[#0F172A] truncate"
            >
              {complaint.road_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evidence modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {hasValidImage ? (
            <div className="rounded-lg border border-[#E2E8F0] overflow-hidden bg-slate-100">
              <img
                src={complaint.image_url!}
                alt={`Road hazard evidence at ${complaint.road_name}`}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full max-h-[360px] object-cover block"
              />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] py-12 px-6 flex flex-col items-center justify-center text-center">
              <div className="w-11 h-11 rounded-full bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-[#64748B] mb-3">
                <ImageOff className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">
                No Photographic Evidence Attached
              </p>
              <p className="text-xs text-[#64748B] mt-1 max-w-sm">
                This complaint was triaged via text description, zone criticality, and traffic volume inputs without an uploaded field photo.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B] block mb-1">Priority Score</span>
              <span className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                {complaint.priority_score.toFixed(1)} / 100
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B] flex items-center gap-1 mb-1">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                Department
              </span>
              <span className="font-semibold text-[#0F172A] block truncate">
                {complaint.assigned_department}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B] flex items-center gap-1 mb-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Target SLA
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums block">
                {complaint.recommended_sla}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B] flex items-center gap-1 mb-1">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Crowd Reports
              </span>
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums block">
                {complaint.report_count} {complaint.report_count === 1 ? 'Report' : 'Merged'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{complaint.zone_criticality}</span>
              <span aria-hidden="true">·</span>
              <span>Traffic: {complaint.traffic_volume}</span>
              <span aria-hidden="true">·</span>
              <span>Severity: {complaint.damage_severity}</span>
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              {complaint.description}
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            Close Evidence View
          </button>
        </div>
      </div>
    </div>
  );
}
