export type TriggerType =
  | "time"
  | "device_state"
  | "manual"
  | "webhook"
  | "schedule";

export type AutomationStatus = "enabled" | "disabled";

export interface Automation {
  id: string;
  name: string;
  description: string | null;
  trigger_type: TriggerType;
  trigger_config: TriggerConfig;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  enabled: boolean;
  priority: number;
  schedule: ScheduleConfig | null;
  created_at: string;
  updated_at: string;
}

export interface TriggerConfig {
  // Time-based trigger
  time?: string; // Cron expression or specific time
  days_of_week?: number[]; // 0-6, Sunday = 0

  // Device state trigger
  device_id?: string;
  property?: string;
  operator?: "eq" | "ne" | "gt" | "lt" | "gte" | "lte";
  value?: unknown;

  // Webhook trigger
  webhook_path?: string;
}

export interface AutomationCondition {
  type: "device_state" | "time" | "day_of_week";
  device_id?: string;
  property?: string;
  operator?: "eq" | "ne" | "gt" | "lt" | "gte" | "lte" | "and" | "or";
  value?: unknown;
}

export interface AutomationAction {
  type: "device_control" | "scene_execute" | "delay" | "notification";
  device_id?: string;
  scene_id?: string;
  action?: string;
  params?: Record<string, unknown>;
  delay?: number; // Milliseconds
}

export interface ScheduleConfig {
  cron?: string;
  timezone?: string;
  start_date?: string;
  end_date?: string;
}

