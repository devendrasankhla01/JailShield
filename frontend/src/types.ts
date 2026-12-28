export interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'officer' | 'supervisor' | 'admin';
  jail_name: string;
  is_active: boolean;
}

export interface Segment {
  id: number;
  speaker: string;
  start_time: number;
  end_time: number;
  text: string;
  confidence?: number | null;
}

export interface AlertItem {
  id: number;
  recording_id: number;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'review_needed';
  start_time: number;
  quote: string;
  reason: string;
  status: 'new' | 'acknowledged' | 'escalated' | 'closed';
  feedback: 'none' | 'correct' | 'false_alert';
  officer_remarks?: string | null;
  created_at: string;
  updated_at: string;
  prisoner_id?: string | null;
  jail_name?: string | null;
  caller_number?: string | null;
}

export interface Recording {
  id: number;
  filename: string;
  file_hash: string;
  prisoner_id: string;
  caller_name?: string | null;
  caller_relation: string;
  caller_number: string;
  jail_name: string;
  call_date: string;
  duration_seconds?: number | null;
  status: 'uploaded' | 'transcribing' | 'analysing' | 'done' | 'failed' | 'excluded_privileged';
  error_message?: string | null;
  low_confidence: boolean;
  stt_provider?: string | null;
  created_at: string;
  alert_count: number;
  repeated_flagged_number: boolean;
}

export interface RecordingDetail extends Recording {
  segments: Segment[];
  alerts: AlertItem[];
}

export interface DashboardStats {
  total_recordings: number;
  live_calls: number;
  flagged_conversations: number;
  pending_reviews: number;
  by_category: Record<string, number>;
  by_status: Record<string, number>;
  feedback_stats: {
    correct: number;
    false_alert: number;
    accuracy_pct: number | null;
  };
}

export interface AuditLogItem {
  id: number;
  username: string;
  action: string;
  item_type: string;
  item_id?: string | null;
  details?: string | null;
  created_at: string;
}

export interface PrivilegedNumber {
  id: number;
  phone_number: string;
  label: string;
  created_at: string;
}
