
export interface LogEntry {
  id: string;
  timestamp: Date;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

export interface Message {
  role: 'user' | 'leo';
  content: string;
  groundingLinks?: Array<{ title: string; uri: string }>;
  isThinking?: boolean;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: Date;
}

export interface LeoTask {
  id: string;
  title: string;
  type: 'todo' | 'reminder';
  priority: 'low' | 'medium' | 'high';
  timestamp: Date;
  status: 'pending' | 'completed';
}

export interface MemoryEntry {
  id: string;
  timestamp: string;
  role: 'user' | 'leo';
  content: string;
  category?: 'medical' | 'personal' | 'task' | 'general';
}

export interface BackupState {
  lastBackup: string;
  status: 'idle' | 'syncing' | 'completed';
}

export interface HealthMetric {
  type: 'heart_rate' | 'sleep' | 'steps';
  value: number;
  timestamp: string;
}

export interface WellnessState {
  mood: string;
  stressLevel: 'low' | 'medium' | 'high';
  lastSession: string;
}

export interface RoutinePattern {
  id: string;
  hour: number;
  minute: number;
  actionType: 'wellness_check' | 'task_review' | 'exercise' | 'medication' | 'general';
  description: string;
  frequency: number;
  lastTriggered?: string;
}
