export type ZoneCriticality =
  | 'Hospital/School'
  | 'Main Highway'
  | 'Commercial Hub'
  | 'Residential Lane';

export type TrafficVolume = 'Low' | 'Medium' | 'High';

export type DamageSeverity = 'Minor' | 'Moderate' | 'Severe';

export type UrgencyLevel = 'Critical' | 'High' | 'Moderate' | 'Low';

export type Department =
  | 'WASA'
  | 'City Corporation'
  | 'Roads & Highways'
  | 'DESCO';

export type ComplaintStatus =
  | 'Pending'
  | 'Team Dispatched'
  | 'Resolved'
  | 'Dismissed Fake';

export type AppRole = 'citizen' | 'authority';

export type UserRole = 'citizen' | 'officer';

export interface AuthUser {
  id: string;
  name: string;
  identifier: string;
  role: UserRole;
  department?: Department;
}

export interface OfficialReply {
  id: string;
  officerName: string;
  department: Department;
  replyText: string;
  created_at: string;
  updated_at?: string;
}

export interface OfficialReplyInput {
  officerName: string;
  department: Department;
  replyText: string;
}

export interface CitizenComment {
  id: string;
  author: string;
  text: string;
  created_at: string;
  official_reply?: OfficialReply | null;
}

export interface CommentSubmissionInput {
  author: string;
  text: string;
}

export interface ComplaintRecord {
  id: string;
  road_name: string;
  zone_criticality: ZoneCriticality;
  description: string;
  traffic_volume: TrafficVolume;
  damage_severity: DamageSeverity;
  priority_score: number;
  urgency_level: UrgencyLevel;
  assigned_department: Department;
  recommended_sla: string;
  report_count: number;
  status: ComplaintStatus;
  image_url: string | null;
  submitted_by?: string;
  submittedAt: string;
  comments: CitizenComment[];
  created_at: string;
  updated_at: string;
  trust_score?: number;
  is_suspected_fake?: boolean;
  verification_reason?: string;
}

export interface ComplaintSubmissionInput {
  road_name: string;
  zone_criticality: ZoneCriticality;
  description: string;
  traffic_volume: TrafficVolume;
  damage_severity: DamageSeverity;
  imageFile: File | null;
  submitted_by?: string;
}

export interface TriageReceipt {
  complaint: ComplaintRecord;
  merged: boolean;
  previousReportCount: number;
  submittedAt?: string;
}
