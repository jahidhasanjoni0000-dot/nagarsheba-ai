import { predictWithNeuralNetwork } from './neuralEngine';
import type {
  CitizenComment,
  CommentSubmissionInput,
  ComplaintRecord,
  ComplaintStatus,
  ComplaintSubmissionInput,
  DamageSeverity,
  Department,
  OfficialReply,
  OfficialReplyInput,
  TrafficVolume,
  TriageReceipt,
  UrgencyLevel,
  ZoneCriticality,
} from '../types/complaint';

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';
const STORAGE_KEY = 'nagarsheba_ai_complaints_v1';

export function formatSubmissionTimestamp(dateInput: Date | string = new Date()): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return validDate
    .toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    .replace(' at ', ', ')
    .replace(/\b(am|pm)\b/gi, (match) => match.toUpperCase());
}

const INITIAL_SEED_COMPLAINTS: ComplaintRecord[] = [
  {
    id: 'NS-2026-0104',
    road_name: 'Dhaka Medical Gate Road',
    zone_criticality: 'Hospital/School',
    description:
      'Knee-deep stagnant rainwater and collapsed asphalt edges right outside the emergency gate, delaying ambulance entry and pedestrian access.',
    traffic_volume: 'High',
    damage_severity: 'Severe',
    priority_score: 94.2,
    urgency_level: 'Critical',
    assigned_department: 'WASA',
    recommended_sla: 'Within 6 Hours',
    report_count: 5,
    status: 'Pending',
    image_url: '/src/assets/images/dhaka_medical_waterlogging_1795537854084.jpg',
    submitted_by: 'Farhana Yasmin',
    submittedAt: '24 Nov 2026, 12:15 PM',
    comments: [
      {
        id: 'CMT-104-1',
        author: 'Md. Rafiqul Islam (Attendant)',
        text: 'Ambulance stuck near gate 2, water level still rising.',
        created_at: '2026-11-24T07:45:00Z',
      },
      {
        id: 'CMT-104-2',
        author: 'Farhana Yasmin',
        text: 'Rickshaws cannot pass the submerged pothole stretch in front of the pharmacy row.',
        created_at: '2026-11-24T08:12:00Z',
      },
    ],
    created_at: '2026-11-24T06:15:00Z',
    updated_at: '2026-11-24T08:10:00Z',
  },
  {
    id: 'NS-2026-0103',
    road_name: 'Mirpur-10 Circle',
    zone_criticality: 'Main Highway',
    description:
      'Deep crater pothole and broken iron drainage grate near the intersection bus lane, forcing heavy traffic to swerve abruptly.',
    traffic_volume: 'High',
    damage_severity: 'Severe',
    priority_score: 88.6,
    urgency_level: 'Critical',
    assigned_department: 'Roads & Highways',
    recommended_sla: 'Within 6 Hours',
    report_count: 4,
    status: 'Team Dispatched',
    image_url: '/src/assets/images/mirpur_circle_pothole_1795537854187.jpg',
    submitted_by: 'Tanvir Ahmed',
    submittedAt: '24 Nov 2026, 11:30 AM',
    comments: [
      {
        id: 'CMT-103-1',
        author: 'Tanvir Ahmed',
        text: 'Traffic police placed temporary cones around the crater, waiting for asphalt repair crew.',
        created_at: '2026-11-24T07:50:00Z',
        official_reply: {
          id: 'RPL-103-1',
          officerName: 'Engr. Tariq Mahmud',
          department: 'Roads & Highways',
          replyText:
            'Emergency patching unit and steel grating crew have been dispatched from Mirpur Depot; perimeter barricades will be reinforced within 45 minutes.',
          created_at: '2026-11-24T08:05:00Z',
        },
      },
    ],
    created_at: '2026-11-24T05:30:00Z',
    updated_at: '2026-11-24T07:45:00Z',
  },
  {
    id: 'NS-2026-0102',
    road_name: 'Uttara Sector-7',
    zone_criticality: 'Commercial Hub',
    description:
      'Collapsed concrete stormwater drain slab exposing an open trench along the pedestrian sidewalk near commercial clinics.',
    traffic_volume: 'Medium',
    damage_severity: 'Moderate',
    priority_score: 68.4,
    urgency_level: 'High',
    assigned_department: 'City Corporation',
    recommended_sla: 'Within 24 Hours',
    report_count: 2,
    status: 'Pending',
    image_url: '/src/assets/images/uttara_drain_collapse_1795537854861.jpg',
    submitted_by: 'Nusrat Jahan',
    submittedAt: '24 Nov 2026, 10:10 AM',
    comments: [
      {
        id: 'CMT-102-1',
        author: 'Nusrat Jahan',
        text: 'Pedestrians are forced onto the main road lane to bypass the open slab.',
        created_at: '2026-11-24T06:40:00Z',
      },
    ],
    created_at: '2026-11-24T04:10:00Z',
    updated_at: '2026-11-24T06:55:00Z',
  },
  {
    id: 'NS-2026-0101',
    road_name: 'Dhanmondi Lane 8',
    zone_criticality: 'Residential Lane',
    description:
      'Leaning utility pole with low-hanging tangled electrical and fiber cables above broken kerbstone pavement.',
    traffic_volume: 'Medium',
    damage_severity: 'Moderate',
    priority_score: 54.0,
    urgency_level: 'Moderate',
    assigned_department: 'DESCO',
    recommended_sla: 'Within 72 Hours',
    report_count: 1,
    status: 'Pending',
    image_url: '/src/assets/images/dhanmondi_road_hazard_1795537854630.jpg',
    submitted_by: 'Kamrul Hasan',
    submittedAt: '24 Nov 2026, 01:40 AM',
    comments: [],
    created_at: '2026-11-23T19:40:00Z',
    updated_at: '2026-11-23T19:40:00Z',
  },
  {
    id: 'NS-2026-0098',
    road_name: 'Motijheel Link Road',
    zone_criticality: 'Commercial Hub',
    description:
      'Minor surface spalling and faded pedestrian crossing markings near office transit stop.',
    traffic_volume: 'High',
    damage_severity: 'Minor',
    priority_score: 37.5,
    urgency_level: 'Low',
    assigned_department: 'City Corporation',
    recommended_sla: 'Within 7 Days',
    report_count: 1,
    status: 'Resolved',
    image_url: null,
    submittedAt: '23 Nov 2026, 05:20 PM',
    comments: [],
    created_at: '2026-11-23T11:20:00Z',
    updated_at: '2026-11-24T03:00:00Z',
  },
];

function loadFallbackComplaints(): ComplaintRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_COMPLAINTS));
      return [...INITIAL_SEED_COMPLAINTS];
    }
    const parsed = JSON.parse(raw) as ComplaintRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_COMPLAINTS));
      return [...INITIAL_SEED_COMPLAINTS];
    }
    const seedById = new Map(INITIAL_SEED_COMPLAINTS.map((item) => [item.id, item]));
    let migrated = false;
    const hydrated = parsed.map((item) => {
      const seedMatch = seedById.get(item.id);
      let nextItem = item;
      if (!nextItem.submittedAt) {
        migrated = true;
        nextItem = {
          ...nextItem,
          submittedAt:
            seedMatch?.submittedAt ??
            formatSubmissionTimestamp(nextItem.created_at),
        };
      }
      if (!Array.isArray(nextItem.comments)) {
        migrated = true;
        return {
          ...nextItem,
          comments: seedMatch ? [...seedMatch.comments] : [],
        };
      }
      if (seedMatch) {
        const seedCommentsById = new Map(seedMatch.comments.map((c) => [c.id, c]));
        const nextComments = nextItem.comments.map((c) => {
          const seedComment = seedCommentsById.get(c.id);
          if (seedComment?.official_reply && c.official_reply === undefined) {
            migrated = true;
            return { ...c, official_reply: seedComment.official_reply };
          }
          return c;
        });
        return { ...nextItem, comments: nextComments };
      }
      return nextItem;
    });
    if (migrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
    }
    return hydrated;
  } catch {
    return [...INITIAL_SEED_COMPLAINTS];
  }
}

function saveFallbackComplaints(items: ComplaintRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in restricted preview modes
  }
}

function normalizeRoadKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(main road|road|rd|street|st|lane|avenue|ave|circle|crossing)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function inferDepartment(description: string, zone: ZoneCriticality): Department {
  const text = description.toLowerCase();
  if (
    /(waterlog|flood|stagnant|drainage|sewer|manhole|wasa|submerged|overflow|water pipe|leak)/i.test(
      text
    )
  ) {
    return 'WASA';
  }
  if (
    /(electric|pole|wire|cable|transformer|desco|spark|voltage|live wire|streetlight|power)/i.test(
      text
    )
  ) {
    return 'DESCO';
  }
  if (
    zone === 'Main Highway' ||
    /(highway|flyover|crater|arterial|bridge|expressway|median|rhd|bus lane)/i.test(text)
  ) {
    return 'Roads & Highways';
  }
  return 'City Corporation';
}

function computePriorityScore(
  zone: ZoneCriticality,
  traffic: TrafficVolume,
  severity: DamageSeverity,
  description: string,
  reportCount: number
): number {
  const zoneWeights: Record<ZoneCriticality, number> = {
    'Hospital/School': 32,
    'Main Highway': 26,
    'Commercial Hub': 20,
    'Residential Lane': 13,
  };
  const trafficWeights: Record<TrafficVolume, number> = {
    High: 21,
    Medium: 13,
    Low: 6,
  };
  const severityWeights: Record<DamageSeverity, number> = {
    Severe: 27,
    Moderate: 16,
    Minor: 7,
  };

  let nlpRiskBoost = 2.0;
  const text = description.toLowerCase();
  if (/(ambulance|hospital|emergency|school|children|live wire|spark|sinkhole|collapse)/i.test(text)) {
    nlpRiskBoost += 6.5;
  }
  if (/(knee-deep|waist|submerged|flood|crater|blocked|accident|impassable|open trench)/i.test(text)) {
    nlpRiskBoost += 4.5;
  }
  if (/(broken|exposed|dark|slippery|congested|overflow)/i.test(text)) {
    nlpRiskBoost += 2.0;
  }

  const crowdBoost = Math.min((reportCount - 1) * 3.8, 15.0);
  const raw =
    zoneWeights[zone] +
    trafficWeights[traffic] +
    severityWeights[severity] +
    nlpRiskBoost +
    crowdBoost;

  const bounded = Math.min(99.4, Math.max(12.0, Number(raw.toFixed(1))));
  return bounded;
}

function classifyUrgency(score: number): { urgency: UrgencyLevel; sla: string } {
  if (score >= 80) {
    return { urgency: 'Critical', sla: 'Within 6 Hours' };
  }
  if (score >= 60) {
    return { urgency: 'High', sla: 'Within 24 Hours' };
  }
  if (score >= 40) {
    return { urgency: 'Moderate', sla: 'Within 72 Hours' };
  }
  return { urgency: 'Low', sla: 'Within 7 Days' };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.readAsDataURL(file);
  });
}

function normalizeServerComplaint(raw: Record<string, unknown>): ComplaintRecord {
  const score = Number(raw.priority_score ?? 50);
  const { urgency, sla } = classifyUrgency(score);
  return {
    id: String(raw.id ?? `NS-${Date.now()}`),
    road_name: String(raw.road_name ?? 'Unnamed Road'),
    zone_criticality: (raw.zone_criticality as ZoneCriticality) ?? 'Residential Lane',
    description: String(raw.description ?? ''),
    traffic_volume: (raw.traffic_volume as TrafficVolume) ?? 'Medium',
    damage_severity: (raw.damage_severity as DamageSeverity) ?? 'Moderate',
    priority_score: Number(score.toFixed(1)),
    urgency_level: (raw.urgency_level as UrgencyLevel) ?? urgency,
    assigned_department: (raw.assigned_department as Department) ?? 'City Corporation',
    recommended_sla: String(raw.recommended_sla ?? sla),
    report_count: Number(raw.report_count ?? 1),
    status: (raw.status as ComplaintStatus) ?? 'Pending',
    image_url: raw.image_url
      ? String(raw.image_url).startsWith('http') || String(raw.image_url).startsWith('data:')
        ? String(raw.image_url)
        : `${API_BASE_URL}${String(raw.image_url).startsWith('/') ? '' : '/'}${String(raw.image_url)}`
      : null,
    submitted_by: raw.submitted_by ? String(raw.submitted_by) : 'Verified Citizen',
    submittedAt: raw.submittedAt
      ? String(raw.submittedAt)
      : raw.submitted_at
        ? String(raw.submitted_at)
        : formatSubmissionTimestamp(
            String(raw.created_at ?? new Date().toISOString())
          ),
    comments: Array.isArray(raw.comments)
      ? (raw.comments as Array<Record<string, unknown>>).map((c, idx) => {
          const rawReply = c.official_reply as Record<string, unknown> | null | undefined;
          const official_reply: OfficialReply | null = rawReply
            ? {
                id: String(rawReply.id ?? `RPL-${Date.now()}`),
                officerName: String(rawReply.officerName ?? 'Authority Officer'),
                department: (rawReply.department as Department) ?? 'City Corporation',
                replyText: String(rawReply.replyText ?? ''),
                created_at: String(rawReply.created_at ?? new Date().toISOString()),
                updated_at: rawReply.updated_at ? String(rawReply.updated_at) : undefined,
              }
            : null;
          return {
            id: String(c.id ?? `CMT-${Date.now()}-${idx}`),
            author: String(c.author ?? 'Local Citizen'),
            text: String(c.text ?? ''),
            created_at: String(c.created_at ?? new Date().toISOString()),
            official_reply,
          };
        })
      : [],
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchComplaints(): Promise<{
  complaints: ComplaintRecord[];
  usingFallback: boolean;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}/api/complaints`, {
      method: 'GET',
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const list: Array<Record<string, unknown>> = Array.isArray(data)
      ? data
      : Array.isArray(data?.complaints)
        ? data.complaints
        : [];
    return {
      complaints: list.map((item) => normalizeServerComplaint(item)),
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);
    return {
      complaints: loadFallbackComplaints(),
      usingFallback: true,
    };
  }
}

export async function submitComplaint(
  input: ComplaintSubmissionInput
): Promise<{ receipt: TriageReceipt; complaints: ComplaintRecord[]; usingFallback: boolean }> {
  const formData = new FormData();
  formData.append('road_name', input.road_name.trim());
  formData.append('zone_criticality', input.zone_criticality);
  formData.append('description', input.description.trim());
  formData.append('traffic_volume', input.traffic_volume);
  formData.append('damage_severity', input.damage_severity);
  if (input.submitted_by) {
    formData.append('submitted_by', input.submitted_by);
  }
  const submittedAt = formatSubmissionTimestamp();
  formData.append('submittedAt', submittedAt);
  if (input.imageFile) {
    formData.append('image', input.imageFile);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}/api/complaints`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const rawComplaint = (payload.complaint as Record<string, unknown>) ?? payload;
    const complaint = normalizeServerComplaint(rawComplaint);
    const merged = Boolean(payload.merged ?? complaint.report_count > 1);
    const refreshed = await fetchComplaints();

    return {
      receipt: {
        complaint,
        merged,
        previousReportCount: merged ? Math.max(1, complaint.report_count - 1) : 0,
        submittedAt,
      },
      complaints: refreshed.complaints,
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);

    // Graceful preview fallback with deterministic NLP triage & crowd merging
    const existingList = loadFallbackComplaints();
    const incomingKey = normalizeRoadKey(input.road_name);
    const nowIso = new Date().toISOString();

    let uploadedImageUrl: string | null = null;
    if (input.imageFile) {
      try {
        uploadedImageUrl = await readFileAsDataUrl(input.imageFile);
      } catch {
        uploadedImageUrl = null;
      }
    }

    const matchIndex = existingList.findIndex((item) => {
      if (item.status === 'Resolved') return false;
      const existingKey = normalizeRoadKey(item.road_name);
      return (
        existingKey === incomingKey ||
        (incomingKey.length >= 6 &&
          (existingKey.includes(incomingKey) || incomingKey.includes(existingKey)))
      );
    });

    if (matchIndex !== -1) {
      const target = existingList[matchIndex];
      const prevCount = target.report_count;
      const nextCount = prevCount + 1;
      const mergedSeverity: DamageSeverity =
        target.damage_severity === 'Severe' || input.damage_severity === 'Severe'
          ? 'Severe'
          : target.damage_severity === 'Moderate' || input.damage_severity === 'Moderate'
            ? 'Moderate'
            : 'Minor';
      const mergedTraffic: TrafficVolume =
        target.traffic_volume === 'High' || input.traffic_volume === 'High'
          ? 'High'
          : target.traffic_volume === 'Medium' || input.traffic_volume === 'Medium'
            ? 'Medium'
            : 'Low';
            const nnMerged = predictWithNeuralNetwork({
              description: `${target.description} ${input.description}`,
              zone_criticality: target.zone_criticality,
              traffic_volume: mergedTraffic,
              damage_severity: mergedSeverity,
              report_count: nextCount,
            });
            const finalScore = Math.max(target.priority_score, nnMerged.priority_score);
            const { urgency, sla } = classifyUrgency(finalScore);
      
            const updatedComplaint: ComplaintRecord = {
              ...target,
              traffic_volume: mergedTraffic,
              damage_severity: mergedSeverity,
              description:
                input.description.trim().length > target.description.length
                  ? input.description.trim()
                  : target.description,
              priority_score: finalScore,
              urgency_level: urgency,
              recommended_sla: sla,
              report_count: nextCount,
              image_url: uploadedImageUrl ?? target.image_url,
              updated_at: nowIso,
            };
      
            const nextList = existingList.map((item, idx) =>
              idx === matchIndex ? updatedComplaint : item
            );
            saveFallbackComplaints(nextList);
      
            return {
              receipt: {
                complaint: updatedComplaint,
                merged: true,
                previousReportCount: prevCount,
                submittedAt,
              },
              complaints: nextList,
              usingFallback: false,
            };
          }
      
          const nnResult = predictWithNeuralNetwork({
            description: input.description,
            zone_criticality: input.zone_criticality,
            traffic_volume: input.traffic_volume,
            damage_severity: input.damage_severity,
            report_count: 1,
          });
      
          const createdComplaint: ComplaintRecord = {
            id: `NS-2026-${String(Math.floor(105 + Math.random() * 890))}`,
            road_name: input.road_name.trim(),
            zone_criticality: input.zone_criticality,
            description: input.description.trim(),
            traffic_volume: input.traffic_volume,
            damage_severity: input.damage_severity,
            priority_score: nnResult.priority_score,
            urgency_level: nnResult.urgency_level,
            assigned_department: nnResult.assigned_department,
            recommended_sla: nnResult.recommended_sla,
            report_count: 1,
            status: 'Pending',
            image_url: uploadedImageUrl,
            submitted_by: input.submitted_by?.trim() || 'Verified Citizen',
            submittedAt,
            comments: [],
            created_at: nowIso,
            updated_at: nowIso,
          };
      
          const nextList = [createdComplaint, ...existingList];
          saveFallbackComplaints(nextList);
      
          return {
            receipt: {
              complaint: createdComplaint,
              merged: false,
              previousReportCount: 0,
              submittedAt,
            },
            complaints: nextList,
            usingFallback: false,
          };
        }
      }

export async function updateComplaintStatus(
  id: string,
  status: ComplaintStatus
): Promise<{ updated: ComplaintRecord | null; complaints: ComplaintRecord[]; usingFallback: boolean }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}/api/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const raw = (await response.json()) as Record<string, unknown>;
    const updated = normalizeServerComplaint(raw);
    const refreshed = await fetchComplaints();

    return {
      updated,
      complaints: refreshed.complaints,
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);

    const existingList = loadFallbackComplaints();
    const nowIso = new Date().toISOString();
    let updatedItem: ComplaintRecord | null = null;

    const nextList = existingList.map((item) => {
      if (item.id === id) {
        updatedItem = {
          ...item,
          status,
          updated_at: nowIso,
        };
        return updatedItem;
      }
      return item;
    });

    saveFallbackComplaints(nextList);

    return {
      updated: updatedItem,
      complaints: nextList,
      usingFallback: true,
    };
  }
}

export async function addComplaintComment(
  id: string,
  input: CommentSubmissionInput
): Promise<{
  comment: CitizenComment;
  updated: ComplaintRecord | null;
  complaints: ComplaintRecord[];
  usingFallback: boolean;
}> {
  const author = input.author.trim() || 'Local Citizen';
  const text = input.text.trim();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/complaints/${encodeURIComponent(id)}/comments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, text }),
        signal: controller.signal,
      }
    );
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const refreshed = await fetchComplaints();
    const updated =
      refreshed.complaints.find((item) => item.id === id) ?? null;

    const comment: CitizenComment = {
      id: String(payload.id ?? `CMT-${Date.now()}`),
      author: String(payload.author ?? author),
      text: String(payload.text ?? text),
      created_at: String(payload.created_at ?? new Date().toISOString()),
    };

    return {
      comment,
      updated,
      complaints: refreshed.complaints,
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);

    const existingList = loadFallbackComplaints();
    const nowIso = new Date().toISOString();
    const newComment: CitizenComment = {
      id: `CMT-${Date.now().toString(36).toUpperCase()}`,
      author,
      text,
      created_at: nowIso,
    };

    let updatedItem: ComplaintRecord | null = null;
    const nextList = existingList.map((item) => {
      if (item.id === id) {
        const currentComments = Array.isArray(item.comments) ? item.comments : [];
        updatedItem = {
          ...item,
          comments: [...currentComments, newComment],
          updated_at: nowIso,
        };
        return updatedItem;
      }
      return item;
    });

    saveFallbackComplaints(nextList);

    return {
      comment: newComment,
      updated: updatedItem,
      complaints: nextList,
      usingFallback: true,
    };
  }
}

export async function replyToComplaintComment(
  complaintId: string,
  commentId: string,
  input: OfficialReplyInput
): Promise<{
  reply: OfficialReply;
  updated: ComplaintRecord | null;
  complaints: ComplaintRecord[];
  usingFallback: boolean;
}> {
  const officerName = input.officerName.trim() || 'Authority Officer';
  const department = input.department;
  const replyText = input.replyText.trim();

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/complaints/${encodeURIComponent(complaintId)}/comments/${encodeURIComponent(commentId)}/reply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ officerName, department, replyText }),
        signal: controller.signal,
      }
    );
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const refreshed = await fetchComplaints();
    const updated =
      refreshed.complaints.find((item) => item.id === complaintId) ?? null;

    const reply: OfficialReply = {
      id: String(payload.id ?? `RPL-${Date.now()}`),
      officerName: String(payload.officerName ?? officerName),
      department: (payload.department as Department) ?? department,
      replyText: String(payload.replyText ?? replyText),
      created_at: String(payload.created_at ?? new Date().toISOString()),
      updated_at: payload.updated_at ? String(payload.updated_at) : undefined,
    };

    return {
      reply,
      updated,
      complaints: refreshed.complaints,
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);

    const existingList = loadFallbackComplaints();
    const nowIso = new Date().toISOString();
    let savedReply: OfficialReply = {
      id: `RPL-${Date.now().toString(36).toUpperCase()}`,
      officerName,
      department,
      replyText,
      created_at: nowIso,
    };
    let updatedItem: ComplaintRecord | null = null;

    const nextList = existingList.map((item) => {
      if (item.id !== complaintId) return item;
      const currentComments = Array.isArray(item.comments) ? item.comments : [];
      const nextComments = currentComments.map((c) => {
        if (c.id !== commentId) return c;
        const existingReply = c.official_reply;
        savedReply = existingReply
          ? {
              ...existingReply,
              officerName,
              department,
              replyText,
              updated_at: nowIso,
            }
          : {
              id: `RPL-${Date.now().toString(36).toUpperCase()}`,
              officerName,
              department,
              replyText,
              created_at: nowIso,
            };
        return {
          ...c,
          official_reply: savedReply,
        };
      });
      updatedItem = {
        ...item,
        comments: nextComments,
        updated_at: nowIso,
      };
      return updatedItem;
    });

    saveFallbackComplaints(nextList);

    return {
      reply: savedReply,
      updated: updatedItem,
      complaints: nextList,
      usingFallback: true,
    };
  }
}

export async function deleteCommentOfficialReply(
  complaintId: string,
  commentId: string
): Promise<{
  updated: ComplaintRecord | null;
  complaints: ComplaintRecord[];
  usingFallback: boolean;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/complaints/${encodeURIComponent(complaintId)}/comments/${encodeURIComponent(commentId)}/reply`,
      {
        method: 'DELETE',
        signal: controller.signal,
      }
    );
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const refreshed = await fetchComplaints();
    const updated =
      refreshed.complaints.find((item) => item.id === complaintId) ?? null;

    return {
      updated,
      complaints: refreshed.complaints,
      usingFallback: false,
    };
  } catch {
    window.clearTimeout(timeoutId);

    const existingList = loadFallbackComplaints();
    const nowIso = new Date().toISOString();
    let updatedItem: ComplaintRecord | null = null;

    const nextList = existingList.map((item) => {
      if (item.id !== complaintId) return item;
      const currentComments = Array.isArray(item.comments) ? item.comments : [];
      const nextComments = currentComments.map((c) =>
        c.id === commentId ? { ...c, official_reply: null } : c
      );
      updatedItem = {
        ...item,
        comments: nextComments,
        updated_at: nowIso,
      };
      return updatedItem;
    });

    saveFallbackComplaints(nextList);

    return {
      updated: updatedItem,
      complaints: nextList,
      usingFallback: true,
    };
  }
}
