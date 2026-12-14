import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
  GitMerge,
  ImagePlus,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  CommentSubmissionInput,
  ComplaintRecord,
  ComplaintSubmissionInput,
  DamageSeverity,
  TrafficVolume,
  TriageReceipt,
  UrgencyLevel,
  ZoneCriticality,
} from '../types/complaint';
import { StatusBadge, UrgencyBadge } from './Badges';

interface CitizenPortalProps {
  currentUser: AuthUser;
  complaints: ComplaintRecord[];
  isLoadingComplaints: boolean;
  latestReceipt: TriageReceipt | null;
  onSubmitReport: (input: ComplaintSubmissionInput) => Promise<void>;
  onAddComment: (id: string, input: CommentSubmissionInput) => Promise<void>;
}

type ZoneOption = ZoneCriticality | 'Others';

const ZONE_OPTIONS: ZoneOption[] = [
  'Hospital/School',
  'Main Highway',
  'Commercial Hub',
  'Residential Lane',
  'Others',
];

const TRAFFIC_OPTIONS: TrafficVolume[] = ['Low', 'Medium', 'High'];
const SEVERITY_OPTIONS: DamageSeverity[] = ['Minor', 'Moderate', 'Severe'];

interface SamplePreset {
  label: string;
  road_name: string;
  zone_criticality: ZoneOption;
  description: string;
  traffic_volume: TrafficVolume;
  damage_severity: DamageSeverity;
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    label: 'Hospital Gate Flooding',
    road_name: 'Dhaka Medical Gate Road',
    zone_criticality: 'Hospital/School',
    description:
      'Severe rainwater stagnation and broken asphalt outside emergency gate, blocking ambulance access and overflowing storm drain.',
    traffic_volume: 'High',
    damage_severity: 'Severe',
  },
  {
    label: 'Highway Crater (Merge Test)',
    road_name: 'Mirpur-10 Circle',
    zone_criticality: 'Main Highway',
    description:
      'Deep asphalt crater expanding near bus stop drainage grate, causing heavy evening traffic bottleneck and vehicle damage.',
    traffic_volume: 'High',
    damage_severity: 'Severe',
  },
  {
    label: 'Leaning Utility Pole',
    road_name: 'Banani Road 11',
    zone_criticality: 'Commercial Hub',
    description:
      'Leaning electric pole with sparking overhead cables and broken pavement edge near pedestrian crossing.',
    traffic_volume: 'High',
    damage_severity: 'Moderate',
  },
  {
    label: 'Blocked Sector Drain',
    road_name: 'Mohammadpur Tajmahal Road',
    zone_criticality: 'Residential Lane',
    description:
      'Clogged roadside drainage chamber causing foul water overflow along school walkway.',
    traffic_volume: 'Medium',
    damage_severity: 'Moderate',
  },
];

function getScoreBarColor(urgency: UrgencyLevel): string {
  switch (urgency) {
    case 'Critical':
      return 'bg-red-600';
    case 'High':
      return 'bg-amber-600';
    case 'Moderate':
      return 'bg-sky-600';
    case 'Low':
      return 'bg-emerald-600';
  }
}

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

export function CitizenPortal({
  currentUser,
  complaints,
  isLoadingComplaints,
  latestReceipt,
  onSubmitReport,
  onAddComment,
}: CitizenPortalProps) {
  const [roadName, setRoadName] = useState('');
  const [zoneCriticality, setZoneCriticality] =
    useState<ZoneOption>('Hospital/School');
  const [customZoneNote, setCustomZoneNote] = useState('');
  const [description, setDescription] = useState('');
  const [trafficVolume, setTrafficVolume] = useState<TrafficVolume>('High');
  const [damageSeverity, setDamageSeverity] = useState<DamageSeverity>('Severe');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [samplesOpen, setSamplesOpen] = useState(false);

  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [postingCommentId, setPostingCommentId] = useState<string | null>(null);
  const [trackerSearch, setTrackerSearch] = useState('');
  const [myReportsOnly, setMyReportsOnly] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const samplesMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!samplesOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        samplesMenuRef.current &&
        !samplesMenuRef.current.contains(event.target as Node)
      ) {
        setSamplesOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [samplesOpen]);

  const handleImageSelect = (file: File | null) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (!file) {
      setImageFile(null);
      setPreviewUrl(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFormError('Please upload a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    setFormError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const applySamplePreset = (preset: SamplePreset) => {
    setRoadName(preset.road_name);
    setZoneCriticality(preset.zone_criticality);
    if (preset.zone_criticality !== 'Others') {
      setCustomZoneNote('');
    }
    setDescription(preset.description);
    setTrafficVolume(preset.traffic_volume);
    setDamageSeverity(preset.damage_severity);
    setFormError('');
    setSamplesOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!roadName.trim()) {
      setFormError('Please enter a Road Name or Landmark.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please describe the hazard (at least 10 characters) for AI triage.');
      return;
    }

    const finalDescription =
      zoneCriticality === 'Others' && customZoneNote.trim()
        ? `${description.trim()} [Zone Type: ${customZoneNote.trim()}]`
        : description.trim();

    setFormError('');
    setIsSubmitting(true);
    try {
      await onSubmitReport({
        road_name: roadName,
        zone_criticality: zoneCriticality as ZoneCriticality,
        description: finalDescription,
        traffic_volume: trafficVolume,
        damage_severity: damageSeverity,
        imageFile,
        submitted_by: currentUser.name,
      });

      setRoadName('');
      setCustomZoneNote('');
      setDescription('');
      handleImageSelect(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const sortedTracker = [...complaints]
    .filter((item) => {
      if (myReportsOnly) {
        const submitter = (item.submitted_by ?? '').trim().toLowerCase();
        if (submitter !== currentUser.name.trim().toLowerCase()) {
          return false;
        }
      }
      const query = trackerSearch.trim().toLowerCase();
      if (!query) return true;

      const commentAuthorMatch = Array.isArray(item.comments)
        ? item.comments.some((c) => c.author.toLowerCase().includes(query))
        : false;

      return (
        item.road_name.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.assigned_department.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.submitted_by ?? '').toLowerCase().includes(query) ||
        commentAuthorMatch
      );
    })
    .sort((a, b) => {
      if (a.status === 'Resolved' && b.status !== 'Resolved') return 1;
      if (a.status !== 'Resolved' && b.status === 'Resolved') return -1;
      return b.priority_score - a.priority_score;
    });

  const toggleComments = (id: string) => {
    setExpandedComments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateDraft = (id: string, value: string) => {
    setCommentDrafts((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handlePostComment = async (event: React.FormEvent, id: string) => {
    event.preventDefault();
    const text = (commentDrafts[id] ?? '').trim();
    if (!text) return;

    setPostingCommentId(id);
    try {
      await onAddComment(id, {
        author: currentUser.name,
        text,
      });
      setCommentDrafts((prev) => ({
        ...prev,
        [id]: '',
      }));
    } finally {
      setPostingCommentId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            <span
              style={{
                background: 'linear-gradient(90deg, #059669 0%, #0284C7 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Civic Hazard Intake
            </span>{' '}
            <span style={{ color: '#1E293B' }}>&amp;</span>{' '}
            <span style={{ color: '#2563EB' }}>Live Status</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            Report road hazards for instant AI triage and department routing.
          </p>
        </div>

        <div
          style={{
            backgroundColor: '#ECFDF5',
            backgroundImage: 'linear-gradient(90deg, #ECFDF5 0%, #E0F2FE 100%)',
            border: '1px solid #99F6E4',
            color: '#334155',
          }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium tabular-nums whitespace-nowrap self-start sm:self-auto"
        >
          <span>Active Public Reports:</span>
          <span
            style={{
              backgroundColor: '#CCFBF1',
              border: '1px solid #5EEAD4',
              color: '#0F766E',
            }}
            className="font-mono font-bold px-2 py-0.5 rounded-full"
          >
            {complaints.filter((c) => c.status !== 'Resolved').length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Panel: 7 Columns — Card-Based Sectioned Hazard Form */}
        <section aria-labelledby="report-form-heading" className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h2
                id="report-form-heading"
                className="text-base font-semibold text-[#0F172A]"
              >
                Submit Road &amp; Civic Hazard Report
              </h2>
              <p className="text-xs text-[#64748B]">
                Duplicate reports on the same road auto-merge to boost priority.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Card 1: Location Context */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#0F172A]">Location Context</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="road-name"
                    className="block text-xs font-medium text-[#0F172A] mb-1.5"
                  >
                    Road Name / Landmark
                  </label>
                  <input
                    id="road-name"
                    type="text"
                    value={roadName}
                    onChange={(e) => {
                      setRoadName(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="e.g., Mirpur-10 Circle"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="zone-criticality"
                    className="block text-xs font-medium text-[#0F172A] mb-1.5"
                  >
                    Zone Criticality
                  </label>
                  <select
                    id="zone-criticality"
                    value={zoneCriticality}
                    onChange={(e) => {
                      const nextZone = e.target.value as ZoneOption;
                      setZoneCriticality(nextZone);
                      if (nextZone !== 'Others') {
                        setCustomZoneNote('');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  >
                    {ZONE_OPTIONS.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {zoneCriticality === 'Others' && (
                <div>
                  <label
                    htmlFor="custom-zone-note"
                    className="block text-xs font-medium text-[#0F172A] mb-1.5"
                  >
                    Specify Location / Zone Type <span className="text-[#64748B] font-normal">(Optional)</span>
                  </label>
                  <input
                    id="custom-zone-note"
                    type="text"
                    value={customZoneNote}
                    onChange={(e) => setCustomZoneNote(e.target.value)}
                    placeholder="e.g., Foot overbridge, Market alley, Park entrance"
                    className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              )}
            </div>

            {/* Card 2: Issue Description + Compact Quick Samples Dropdown */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    Issue Description
                  </h3>
                </div>

                <div className="relative" ref={samplesMenuRef}>
                  <button
                    type="button"
                    onClick={() => setSamplesOpen((prev) => !prev)}
                    aria-expanded={samplesOpen}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#475569] bg-[#F8FAFC] hover:bg-slate-100 hover:text-[#0F172A] border border-[#E2E8F0] rounded-md transition-colors cursor-pointer"
                  >
                    <span>Quick Samples</span>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {samplesOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-1.5 w-60 bg-white border border-[#E2E8F0] rounded-lg z-20 py-1 divide-y divide-slate-100"
                    >
                      {SAMPLE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          role="menuitem"
                          onClick={() => applySamplePreset(preset)}
                          className="w-full text-left px-3 py-2 hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-medium text-[#0F172A]">
                            {preset.label}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">
                            {preset.road_name}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="issue-description"
                  className="block text-xs font-medium text-[#0F172A] mb-1.5"
                >
                  Hazard Details (NLP Analysis)
                </label>
                <textarea
                  id="issue-description"
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Describe road collapse, water depth, exposed cables, or blocked access..."
                  className="w-full px-3 py-2 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 resize-y"
                />
              </div>
            </div>

            {/* Card 3: Impact & Evidence + Submit */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <AlertTriangle
                  className="w-4 h-4 text-[#0F766E] shrink-0"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Impact &amp; Evidence
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                    Traffic &amp; Pedestrian Volume
                  </span>
                  <div
                    role="group"
                    aria-label="Traffic and Pedestrian Volume"
                    className="grid grid-cols-3 p-1 bg-slate-100 border border-[#E2E8F0] rounded-lg gap-1"
                  >
                    {TRAFFIC_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setTrafficVolume(option)}
                        className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          trafficVolume === option
                            ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                            : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                    Damage / Waterlogging Severity
                  </span>
                  <div
                    role="group"
                    aria-label="Damage or Waterlogging Severity"
                    className="grid grid-cols-3 p-1 bg-slate-100 border border-[#E2E8F0] rounded-lg gap-1"
                  >
                    {SEVERITY_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setDamageSeverity(option)}
                        className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          damageSeverity === option
                            ? 'bg-white text-[#0F172A] border border-[#E2E8F0]'
                            : 'text-[#475569] hover:text-[#0F172A] border border-transparent'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                  Photo Evidence <span className="text-[#64748B] font-normal">(Optional)</span>
                </span>

                {!previewUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0] ?? null;
                      handleImageSelect(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`border border-dashed rounded-lg px-4 py-4 text-center cursor-pointer transition-colors ${
                      isDragging
                        ? 'border-[#0F766E] bg-teal-50/40'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]'
                    }`}
                  >
                    <ImagePlus
                      className="w-5 h-5 text-[#64748B] mx-auto mb-1.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A]">
                      Click to attach photo or drag and drop
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      PNG, JPG, or WEBP
                    </p>
                  </div>
                ) : (
                  <div className="relative inline-flex items-center gap-3 p-2.5 pr-10 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <img
                      src={previewUrl}
                      alt="Uploaded hazard preview"
                      className="w-14 h-14 object-cover rounded-md border border-[#E2E8F0] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[#0F172A] truncate max-w-[220px]">
                        {imageFile?.name ?? 'Attached Photo'}
                      </p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {imageFile
                          ? `${Math.max(1, Math.round(imageFile.size / 1024))} KB`
                          : 'Ready'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleImageSelect(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove selected photo"
                      className="absolute top-2 right-2 p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-slate-200/70 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    handleImageSelect(file);
                  }}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] disabled:opacity-70 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing Hazard &amp; Routing Department...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Run AI Triage &amp; Submit Report</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right Panel: 5 Columns — Instant AI Triage Receipt & Live Public Tracker */}
        <div className="lg:col-span-5 space-y-5">
          {/* Card 1: Instant AI Triage Receipt Card */}
          <section
            aria-labelledby="triage-receipt-heading"
            className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5"
          >
            {latestReceipt ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-[#0F766E] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2
                        id="triage-receipt-heading"
                        className="text-sm font-semibold text-[#0F172A]"
                      >
                        AI Triage Assessment Complete
                      </h2>
                      <p className="text-xs text-[#64748B] truncate max-w-[260px]">
                        {latestReceipt.complaint.road_name} ·{' '}
                        <span className="font-mono tabular-nums">
                          {latestReceipt.complaint.id}
                        </span>
                        {latestReceipt.complaint.submitted_by && (
                          <> · {latestReceipt.complaint.submitted_by}</>
                        )}
                      </p>
                      <p className="inline-flex items-center gap-1 text-[11px] text-[#475569] tabular-nums mt-0.5">
                        <Clock className="w-3 h-3 text-[#64748B] shrink-0" aria-hidden="true" />
                        <span>
                          Submitted:{' '}
                          {latestReceipt.submittedAt ?? latestReceipt.complaint.submittedAt}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {latestReceipt.merged && (
                  <div className="flex items-start gap-2.5 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
                    <GitMerge
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">Crowd-Merged Report:</span> Combined
                      with an active report on{' '}
                      <span className="font-medium">{latestReceipt.complaint.road_name}</span>{' '}
                      to escalate priority.
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-xs font-medium text-[#475569]">
                      Computed Priority Score
                    </span>
                    <div className="font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
                      {latestReceipt.complaint.priority_score.toFixed(1)}{' '}
                      <span className="text-xs font-normal text-[#64748B]">/ 100</span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-[#E2E8F0]">
                    <div
                      className={`h-full transition-all duration-300 ${getScoreBarColor(
                        latestReceipt.complaint.urgency_level
                      )}`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, latestReceipt.complaint.priority_score)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <span className="text-[11px] text-[#64748B] block mb-1">
                      Urgency Level
                    </span>
                    <UrgencyBadge level={latestReceipt.complaint.urgency_level} />
                  </div>
                  <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <span className="text-[11px] text-[#64748B] block mb-1">
                      Assigned Authority
                    </span>
                    <span className="text-xs font-semibold text-[#0F172A] block truncate">
                      {latestReceipt.complaint.assigned_department}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <span className="text-[11px] text-[#64748B] block mb-1">
                      Recommended SLA
                    </span>
                    <span className="text-xs font-semibold text-[#0F172A] tabular-nums block">
                      {latestReceipt.complaint.recommended_sla}
                    </span>
                  </div>
                  <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <span className="text-[11px] text-[#64748B] block mb-1">
                      Crowd Reports
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums block">
                      {latestReceipt.complaint.report_count}{' '}
                      {latestReceipt.complaint.report_count === 1 ? 'Report' : 'Reports'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="triage-receipt-heading"
                      className="text-sm font-semibold text-[#0F172A] truncate"
                    >
                      Instant AI Triage Receipt
                    </h2>
                    <p className="text-xs text-[#64748B] truncate">
                      Submit a report to view priority score &amp; SLA
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                  0–100
                </span>
              </div>
            )}
          </section>

          {/* Card 2: Live Public Road Status Tracker */}
          <section
            aria-labelledby="public-tracker-heading"
            className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h2
                  id="public-tracker-heading"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Live Public Road Status Tracker
                </h2>
                <p className="text-xs text-[#64748B]">
                  Real-time municipal queue transparency
                </p>
              </div>
              <span className="font-mono text-xs font-medium text-[#475569] tabular-nums">
                {sortedTracker.length} {sortedTracker.length === 1 ? 'Road' : 'Roads'}
              </span>
            </div>

            {/* Compact Search & My Reports Only Toolbar */}
            <div className="px-4 sm:px-5 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={trackerSearch}
                  onChange={(e) => setTrackerSearch(e.target.value)}
                  placeholder="Search road, ID, or issue..."
                  aria-label="Search tracked roads by road name, tracking ID, department, issue, or author"
                  className="w-full pl-8 pr-7 py-1.5 text-xs text-[#0F172A] bg-white border border-[#E2E8F0] rounded-md placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
                />
                {trackerSearch && (
                  <button
                    type="button"
                    onClick={() => setTrackerSearch('')}
                    aria-label="Clear road tracker search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMyReportsOnly((prev) => !prev)}
                aria-pressed={myReportsOnly}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  myReportsOnly
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                My Reports Only
              </button>
            </div>

            {isLoadingComplaints ? (
              <div className="p-4 space-y-2.5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 rounded-lg bg-slate-100 animate-pulse border border-[#E2E8F0]"
                  />
                ))}
              </div>
            ) : sortedTracker.length === 0 ? (
              <div className="p-7 text-center space-y-2">
                <p className="text-sm font-medium text-[#0F172A]">
                  {complaints.length === 0
                    ? 'No road reports recorded yet'
                    : 'No matching road reports found'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {complaints.length === 0
                    ? 'Submitted civic complaints will appear here immediately.'
                    : 'Try adjusting your search query or disabling My Reports Only.'}
                </p>
                {(trackerSearch || myReportsOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackerSearch('');
                      setMyReportsOnly(false);
                    }}
                    className="mt-1 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              <div className="max-h-[560px] overflow-y-auto divide-y divide-[#E2E8F0]">
                {sortedTracker.map((item) => {
                  const comments = Array.isArray(item.comments) ? item.comments : [];
                  const isExpanded = Boolean(expandedComments[item.id]);
                  const draftText = commentDrafts[item.id] ?? '';
                  const isPosting = postingCommentId === item.id;

                  return (
                    <div
                      key={item.id}
                      className="px-4 sm:px-5 py-3 hover:bg-[#F8FAFC] transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <MapPin
                              className="w-3.5 h-3.5 text-[#0F766E] shrink-0"
                              aria-hidden="true"
                            />
                            <h3 className="text-sm font-semibold text-[#0F172A] truncate">
                              {item.road_name}
                            </h3>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B] mt-1">
                            <span className="font-mono tabular-nums">{item.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.zone_criticality}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#475569]">
                              {item.assigned_department}
                            </span>
                            {item.report_count > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-[#0F172A]">
                                  {item.report_count} reports
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.submittedAt}</span>
                          </div>
                        </div>

                        <span className="font-mono text-xs font-semibold text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                          {item.priority_score.toFixed(1)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <UrgencyBadge level={item.urgency_level} />
                          <StatusBadge status={item.status} />
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleComments(item.id)}
                          aria-expanded={isExpanded}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                            isExpanded
                              ? 'bg-teal-50 text-[#0F766E] border-teal-200'
                              : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A] hover:bg-slate-50'
                          }`}
                        >
                          <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Comments ({comments.length})</span>
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pt-2.5 mt-1 border-t border-[#E2E8F0] space-y-2.5">
                          {comments.length > 0 ? (
                            <ul className="space-y-2">
                              {comments.map((comment) => (
                                <li
                                  key={comment.id}
                                  className="px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2"
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-[#0F172A] truncate">
                                        {comment.author}
                                      </span>
                                      <span className="font-mono text-[#64748B] tabular-nums shrink-0">
                                        {formatCommentTimestamp(comment.created_at)}
                                      </span>
                                    </div>
                                    <p className="text-xs text-[#475569] leading-relaxed">
                                      {comment.text}
                                    </p>
                                  </div>

                                  {comment.official_reply && (
                                    <div className="ml-2.5 p-2.5 bg-teal-50/70 border border-teal-200 rounded-md space-y-1">
                                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-[#0F766E] text-white rounded">
                                            <ShieldCheck
                                              className="w-3 h-3 shrink-0"
                                              aria-hidden="true"
                                            />
                                            Authority Response
                                          </span>
                                          <span className="text-[11px] font-semibold text-[#0F172A]">
                                            {comment.official_reply.officerName}
                                          </span>
                                          <span className="text-[11px] font-medium text-[#0F766E]">
                                            · {comment.official_reply.department}
                                          </span>
                                        </div>
                                        <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                                          {formatCommentTimestamp(
                                            comment.official_reply.updated_at ??
                                              comment.official_reply.created_at
                                          )}
                                        </span>
                                      </div>
                                      <p className="text-xs text-[#0F172A] leading-relaxed">
                                        {comment.official_reply.replyText}
                                      </p>
                                    </div>
                                  )}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-[#64748B]">
                              No ground updates yet. Share current road conditions below.
                            </p>
                          )}

                          <form
                            onSubmit={(e) => handlePostComment(e, item.id)}
                            className="space-y-1.5 pt-0.5"
                          >
                            <div className="text-[11px] text-[#64748B]">
                              Posting as{' '}
                              <span className="font-semibold text-[#0F172A]">
                                {currentUser.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={draftText}
                                onChange={(e) => updateDraft(item.id, e.target.value)}
                                placeholder="Add a live ground update or comment..."
                                aria-label={`Add a live ground update for ${item.road_name}`}
                                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs text-[#0F172A] bg-white border border-[#E2E8F0] rounded-md placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
                              />
                              <button
                                type="submit"
                                disabled={isPosting || !draftText.trim()}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {isPosting ? 'Posting...' : 'Post'}
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
