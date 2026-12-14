import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Eye,
  GitMerge,
  Loader2,
  MessageSquare,
  Pencil,
  Reply,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  ComplaintRecord,
  ComplaintStatus,
  Department,
  OfficialReplyInput,
  UrgencyLevel,
} from '../types/complaint';
import { StatusBadge, UrgencyBadge } from './Badges';

interface AuthorityCommandCenterProps {
  currentUser: AuthUser;
  complaints: ComplaintRecord[];
  isLoadingComplaints: boolean;
  onUpdateStatus: (id: string, status: ComplaintStatus) => Promise<void>;
  onReplyComment: (
    complaintId: string,
    commentId: string,
    input: OfficialReplyInput
  ) => Promise<void>;
  onDeleteReply: (complaintId: string, commentId: string) => Promise<void>;
  onInspectEvidence: (complaint: ComplaintRecord) => void;
}

const DEPARTMENT_FILTERS: Array<'All' | Department> = [
  'All',
  'WASA',
  'City Corporation',
  'Roads & Highways',
  'DESCO',
];

const URGENCY_FILTERS: Array<'All' | UrgencyLevel> = [
  'All',
  'Critical',
  'High',
  'Moderate',
  'Low',
];

function formatCommentTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isClosedStatus(status: ComplaintStatus): boolean {
  return status === 'Resolved' || status === 'Dismissed Fake';
}

export function AuthorityCommandCenter({
  currentUser,
  complaints,
  isLoadingComplaints,
  onUpdateStatus,
  onReplyComment,
  onDeleteReply,
  onInspectEvidence,
}: AuthorityCommandCenterProps) {
  const [departmentFilter, setDepartmentFilter] = useState<'All' | Department>('All');
  const [urgencyFilter, setUrgencyFilter] = useState<'All' | UrgencyLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedCommentIds, setExpandedCommentIds] = useState<Record<string, boolean>>({});
  const [activeReplyTarget, setActiveReplyTarget] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingReplyKey, setSavingReplyKey] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const active = complaints.filter((c) => !isClosedStatus(c.status));
    const critical = active.filter((c) => c.urgency_level === 'Critical');
    const hotspots = complaints.filter(
      (c) => c.status !== 'Dismissed Fake' && c.report_count > 1
    );
    const resolved = complaints.filter((c) => c.status === 'Resolved');
    return {
      totalActive: active.length,
      criticalCount: critical.length,
      hotspotCount: hotspots.length,
      resolvedCount: resolved.length,
    };
  }, [complaints]);

  const rankedQueue = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = complaints.filter((item) => {
      if (departmentFilter !== 'All' && item.assigned_department !== departmentFilter) {
        return false;
      }
      if (urgencyFilter !== 'All' && item.urgency_level !== urgencyFilter) {
        return false;
      }
      if (query) {
        const commentAuthorMatch = Array.isArray(item.comments)
          ? item.comments.some((c) => c.author.toLowerCase().includes(query))
          : false;
        const matchesQuery =
          item.road_name.toLowerCase().includes(query) ||
          item.id.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.zone_criticality.toLowerCase().includes(query) ||
          (item.submitted_by ?? '').toLowerCase().includes(query) ||
          commentAuthorMatch;
        if (!matchesQuery) {
          return false;
        }
      }
      return true;
    });

    const activeItems = filtered
      .filter((item) => !isClosedStatus(item.status))
      .sort((a, b) => b.priority_score - a.priority_score);

    const archivedItems = filtered
      .filter((item) => isClosedStatus(item.status))
      .sort((a, b) => b.priority_score - a.priority_score);

    return { activeItems, archivedItems };
  }, [complaints, departmentFilter, urgencyFilter, searchQuery]);

  const handleStatusChange = async (id: string, nextStatus: ComplaintStatus) => {
    setUpdatingId(id);
    try {
      await onUpdateStatus(id, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleCommentsDrawer = (id: string) => {
    setExpandedCommentIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openReplyEditor = (
    complaintId: string,
    commentId: string,
    existingText = ''
  ) => {
    const key = `${complaintId}:${commentId}`;
    setActiveReplyTarget(key);
    setReplyDrafts((prev) => ({
      ...prev,
      [key]: existingText,
    }));
  };

  const handleSendReply = async (
    event: React.FormEvent,
    complaintId: string,
    commentId: string,
    fallbackDepartment: Department
  ) => {
    event.preventDefault();
    const key = `${complaintId}:${commentId}`;
    const text = (replyDrafts[key] ?? '').trim();
    if (!text) return;

    setSavingReplyKey(key);
    try {
      await onReplyComment(complaintId, commentId, {
        officerName: currentUser.name,
        department: currentUser.department ?? fallbackDepartment,
        replyText: text,
      });
      setActiveReplyTarget(null);
      setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
    } finally {
      setSavingReplyKey(null);
    }
  };

  const handleRemoveReply = async (complaintId: string, commentId: string) => {
    const key = `${complaintId}:${commentId}`;
    setSavingReplyKey(key);
    try {
      await onDeleteReply(complaintId, commentId);
      if (activeReplyTarget === key) {
        setActiveReplyTarget(null);
      }
    } finally {
      setSavingReplyKey(null);
    }
  };

  const renderQueueCard = (item: ComplaintRecord, rankNumber: number | null) => {
    const isRankOne = rankNumber === 1;
    const isBusy = updatingId === item.id;
    const isClosed = isClosedStatus(item.status);
    const isDismissedFake = item.status === 'Dismissed Fake';
    const isDispatched = item.status === 'Team Dispatched';
    const comments = Array.isArray(item.comments) ? item.comments : [];
    const isCommentsOpen = Boolean(expandedCommentIds[item.id]);
    const trustScore = item.trust_score ?? 75;
    const isSuspectedFake = Boolean(item.is_suspected_fake) || trustScore < 55;

    return (
      <article
        key={item.id}
        className={`bg-white border rounded-xl p-4 sm:p-5 transition-colors ${
          isDismissedFake
            ? 'border-rose-200 bg-rose-50/20 opacity-85'
            : isRankOne
              ? 'border-[#0F172A]'
              : 'border-[#E2E8F0] hover:border-slate-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-5">
          {/* Left Rank Column */}
          <div className="flex lg:flex-col items-center justify-between lg:justify-center gap-2 lg:w-20 shrink-0">
            {rankNumber !== null ? (
              <div
                className={`w-14 h-14 rounded-lg flex flex-col items-center justify-center border ${
                  isRankOne
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0]'
                }`}
              >
                <span
                  className={`text-[10px] font-medium uppercase tracking-wider ${
                    isRankOne ? 'text-slate-300' : 'text-[#64748B]'
                  }`}
                >
                  Rank
                </span>
                <span className="font-mono text-lg font-semibold leading-none tabular-nums">
                  #{rankNumber}
                </span>
              </div>
            ) : (
              <div
                className={`w-14 h-14 rounded-lg flex flex-col items-center justify-center border ${
                  isDismissedFake
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {isDismissedFake ? (
                  <Ban className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
            )}

            <div className="lg:hidden flex items-center gap-2">
              <span
                style={{
                  backgroundColor: '#ECFDF5',
                  backgroundImage: 'linear-gradient(90deg, #ECFDF5 0%, #CCFBF1 100%)',
                  border: '1px solid #5EEAD4',
                  color: '#0F766E',
                }}
                className="font-mono text-lg font-bold px-2.5 py-0.5 rounded-lg tabular-nums"
              >
                {item.priority_score.toFixed(1)}
              </span>
              <UrgencyBadge level={item.urgency_level} />
            </div>
          </div>

          {/* Center Details */}
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-[#0F172A]">
                {item.road_name}
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium text-[#475569] bg-slate-100 border border-[#E2E8F0] rounded-md">
                {item.zone_criticality}
              </span>
              {isDismissedFake ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-rose-800 bg-rose-100 border border-rose-200 rounded-md">
                  <Ban className="w-3 h-3" aria-hidden="true" />
                  Dismissed Fake
                </span>
              ) : (
                <StatusBadge status={item.status} />
              )}

              {isSuspectedFake && !isDismissedFake && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded-md">
                  <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Needs Verification
                </span>
              )}

              <span
                className={`inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md border tabular-nums ${
                  trustScore >= 75
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    : trustScore >= 55
                      ? 'text-slate-700 bg-slate-100 border-slate-200'
                      : 'text-rose-800 bg-rose-50 border-rose-200'
                }`}
              >
                Trust: {trustScore}%
              </span>

              {item.report_count > 1 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md tabular-nums">
                  <GitMerge className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Crowd Hotspot: {item.report_count} Reports Merged
                </span>
              )}
            </div>

            <p className="text-sm text-[#475569] leading-relaxed">
              {item.description}
            </p>

            {item.verification_reason && (
              <p className="text-[11px] text-[#64748B]">
                Verification Signal:{' '}
                <span className="font-medium text-[#475569]">
                  {item.verification_reason}
                </span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#64748B] pt-0.5">
              <span>
                Department:{' '}
                <strong className="font-semibold text-[#0F172A]">
                  {item.assigned_department}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                SLA Window:{' '}
                <strong className="font-semibold text-[#0F172A]">
                  {item.recommended_sla}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Traffic: <strong className="font-medium text-[#475569]">{item.traffic_volume}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Severity: <strong className="font-medium text-[#475569]">{item.damage_severity}</strong>
              </span>
              {item.submitted_by && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Reporter: <strong className="font-medium text-[#475569]">{item.submitted_by}</strong>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.id}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3 text-[#64748B] shrink-0" aria-hidden="true" />
                <span>
                  Submitted:{' '}
                  <strong className="font-medium text-[#475569]">{item.submittedAt}</strong>
                </span>
              </span>
            </div>
          </div>

          {/* Right Score & Actions */}
          <div className="lg:w-64 shrink-0 flex flex-col lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] lg:pl-5">
            <div className="hidden lg:flex items-center gap-2.5">
              <UrgencyBadge level={item.urgency_level} />
              <div className="text-right">
                <span className="text-[11px] text-[#64748B] block leading-none mb-1">
                  Priority Score
                </span>
                <span
                  style={{
                    backgroundColor: '#ECFDF5',
                    backgroundImage: 'linear-gradient(90deg, #ECFDF5 0%, #CCFBF1 100%)',
                    border: '1px solid #5EEAD4',
                    color: '#0F766E',
                  }}
                  className="inline-block font-mono text-2xl font-bold px-3 py-1 rounded-lg tabular-nums"
                >
                  {item.priority_score.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap lg:justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => onInspectEvidence(item)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                <span>View Evidence</span>
              </button>

              <button
                type="button"
                onClick={() => toggleCommentsDrawer(item.id)}
                aria-expanded={isCommentsOpen}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  isCommentsOpen
                    ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                    : 'bg-white text-[#0F172A] hover:bg-slate-50 border-[#E2E8F0]'
                }`}
              >
                <MessageSquare
                  className={`w-3.5 h-3.5 ${
                    isCommentsOpen ? 'text-[#0F766E]' : 'text-[#475569]'
                  }`}
                  aria-hidden="true"
                />
                <span>Citizen Comments ({comments.length})</span>
                {isCommentsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              {!isClosed ? (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleStatusChange(
                        item.id,
                        isDispatched ? 'Pending' : 'Team Dispatched'
                      )
                    }
                    title={
                      isDispatched
                        ? 'Recall team and reset status to Pending'
                        : 'Dispatch municipal response team'
                    }
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                      isDispatched
                        ? 'bg-teal-50 text-[#0F766E] hover:bg-teal-100 border border-teal-200'
                        : 'bg-[#0F766E] hover:bg-[#0D635C] text-white'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : isDispatched ? (
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{isDispatched ? 'Recall Team' : 'Dispatch Team'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(item.id, 'Resolved')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark Resolved</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(item.id, 'Dismissed Fake')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dismiss Fake</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleStatusChange(item.id, 'Pending')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] bg-slate-50 hover:bg-slate-100 hover:text-[#0F172A] border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Reopen Issue</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {isCommentsOpen && (
          <div className="mt-4 pt-4 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h4 className="text-xs font-semibold text-[#0F172A]">
                Citizen Ground Updates &amp; Comments ({comments.length})
              </h4>
              <span className="text-[11px] text-[#64748B]">
                Live field observations submitted via Citizen Portal
              </span>
            </div>

            {comments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {comments.map((comment) => {
                  const key = `${item.id}:${comment.id}`;
                  const isEditingThis = activeReplyTarget === key;
                  const isSavingThis = savingReplyKey === key;
                  const existingReply = comment.official_reply;

                  return (
                    <div
                      key={comment.id}
                      className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0F172A] truncate">
                            {comment.author}
                          </span>
                          <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                            {formatCommentTimestamp(comment.created_at)}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {comment.text}
                        </p>
                      </div>

                      {existingReply && !isEditingThis && (
                        <div className="ml-2.5 p-2.5 bg-teal-50/70 border border-teal-200 rounded-md space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-[#0F766E] text-white rounded">
                                <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                                Official Response
                              </span>
                              <span className="text-xs font-semibold text-[#0F172A]">
                                {existingReply.officerName}
                              </span>
                              <span className="text-[11px] font-medium text-[#0F766E]">
                                · {existingReply.department}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                              {formatCommentTimestamp(
                                existingReply.updated_at ?? existingReply.created_at
                              )}
                              {existingReply.updated_at ? ' (Edited)' : ''}
                            </span>
                          </div>

                          <p className="text-xs text-[#0F172A] leading-relaxed">
                            {existingReply.replyText}
                          </p>

                          <div className="flex items-center justify-end gap-2 pt-0.5">
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() =>
                                openReplyEditor(item.id, comment.id, existingReply.replyText)
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:text-[#0F172A] bg-white border border-[#E2E8F0] rounded transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() => handleRemoveReply(item.id, comment.id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-red-700 hover:bg-red-50 bg-white border border-red-200 rounded transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {isEditingThis ? (
                        <form
                          onSubmit={(e) =>
                            handleSendReply(
                              e,
                              item.id,
                              comment.id,
                              item.assigned_department
                            )
                          }
                          className="ml-2.5 p-2.5 bg-white border border-[#E2E8F0] rounded-md space-y-2"
                        >
                          <input
                            type="text"
                            value={replyDrafts[key] ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            placeholder="Write an official authority response..."
                            aria-label="Write an official authority response"
                            className="w-full px-2.5 py-1.5 text-xs text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:bg-white"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#64748B] truncate">
                              {currentUser.name} ·{' '}
                              {currentUser.department ?? item.assigned_department}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setActiveReplyTarget(null)}
                                className="px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:text-[#0F172A] bg-white border border-[#E2E8F0] rounded-md cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isSavingThis || !(replyDrafts[key] ?? '').trim()}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {isSavingThis
                                  ? 'Sending...'
                                  : existingReply
                                    ? 'Save Reply'
                                    : 'Send Reply'}
                              </button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        !existingReply && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => openReplyEditor(item.id, comment.id, '')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] bg-white hover:bg-teal-50 border border-teal-200 rounded-md transition-colors cursor-pointer"
                            >
                              <Reply className="w-3 h-3" aria-hidden="true" />
                              <span>Reply</span>
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] py-2">
                No follow-up citizen comments have been posted for this road yet.
              </p>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A]">
            Authority Command Center
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            AI-prioritized civic response queue across municipal engineering agencies.
          </p>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards - Dark Teal & Cyan Grading */}
      <section
        aria-label="Operational Key Performance Indicators"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-[#062B33] border border-[#0E7490] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3 shadow-sm">
          <div>
            <p className="text-xs font-medium text-cyan-200">Total Active Reports</p>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#22D3EE] tabular-nums mt-1.5">
              {metrics.totalActive}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#093B46] border border-[#0891B2]/50 text-[#22D3EE] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-[#062B33] border border-[#0E7490] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3 shadow-sm">
          <div>
            <p className="text-xs font-medium text-cyan-200">Critical Priority Roads</p>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-rose-400 tabular-nums mt-1.5">
              {metrics.criticalCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#093B46] border border-[#0891B2]/50 text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-[#062B33] border border-[#0E7490] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3 shadow-sm">
          <div>
            <p className="text-xs font-medium text-cyan-200">Crowd-Merged Hotspots</p>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-amber-300 tabular-nums mt-1.5">
              {metrics.hotspotCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#093B46] border border-[#0891B2]/50 text-amber-300 flex items-center justify-center shrink-0">
            <GitMerge className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-[#062B33] border border-[#0E7490] rounded-xl p-4 sm:p-5 flex items-start justify-between gap-3 shadow-sm">
          <div>
            <p className="text-xs font-medium text-cyan-200">Resolved Issues</p>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-cyan-300 tabular-nums mt-1.5">
              {metrics.resolvedCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#093B46] border border-[#0891B2]/50 text-cyan-300 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Toolbar & Multi-Filter Bar */}
      <section
        aria-label="Queue Filters"
        className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-department"
              className="text-xs font-medium text-[#475569] whitespace-nowrap"
            >
              Department
            </label>
            <select
              id="filter-department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value as 'All' | Department)}
              className="px-3 py-1.5 text-xs sm:text-sm font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F766E]"
            >
              {DEPARTMENT_FILTERS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Filter by Urgency Level"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-[#E2E8F0] rounded-lg"
          >
            {URGENCY_FILTERS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setUrgencyFilter(level)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  urgencyFilter === level
                    ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                    : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search road, ID, zone, issue, or author..."
            aria-label="Search complaints by road name, tracking ID, zone, issue, or citizen author"
            className="w-full pl-9 pr-8 py-1.5 text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear queue search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* Core Section: AI-Ranked Dynamic Priority Queue */}
      <section aria-labelledby="priority-queue-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="priority-queue-heading"
            className="text-base sm:text-lg font-semibold text-[#0F172A]"
          >
            AI-Ranked Dynamic Priority Queue
          </h2>
          <span className="text-xs text-[#64748B] tabular-nums">
            Sorted by Priority Score (Descending)
          </span>
        </div>

        {isLoadingComplaints ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-32 bg-white border border-[#E2E8F0] rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : rankedQueue.activeItems.length === 0 && rankedQueue.archivedItems.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">
              No matching complaints in the priority queue
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Try clearing your department, urgency, or road search filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setDepartmentFilter('All');
                setUrgencyFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-[#0F766E] bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {rankedQueue.activeItems.map((item, index) =>
              renderQueueCard(item, index + 1)
            )}

            {rankedQueue.archivedItems.length > 0 && (
              <div className="pt-4 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#64748B] whitespace-nowrap">
                    Resolved &amp; Dismissed Archive ({rankedQueue.archivedItems.length})
                  </span>
                  <div className="h-px flex-1 bg-[#E2E8F0]" />
                </div>
                {rankedQueue.archivedItems.map((item) =>
                  renderQueueCard(item, null)
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
