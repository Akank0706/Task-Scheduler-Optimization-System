export interface Task {
  id: string;
  name: string;
  priority: number; // 1 to 5 (or other priorities)
  skill: string;    // 'backend', 'frontend', 'qa', etc.
  deadline: number; // in hours from t0
  duration: number; // in hours
  profit: number;   // importance score
  deps: string[];   // task_ids this task depends on
}

export interface Resource {
  id: string;
  name: string;
  skills: string[];
  shift_start: number; // e.g. 9
  shift_end: number;   // e.g. 17
  max_hours: number;   // e.g. 8
  avatarUrl?: string;
}

export interface ScheduleAssignment {
  task_id: string;
  res_id: string;
  start: number;
  end: number;
}

export interface RunHistoryItem {
  runId: string;
  engine: string;
  timestamp: string;
  onTimePct: number;
  totalLateness: number;
  status: string;
}
