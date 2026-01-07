export interface Scene {
  id: string;
  name: string;
  description: string | null;
  device_actions: SceneDeviceAction[];
  icon: string | null;
  room_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SceneDeviceAction {
  device_id: string;
  action: string;
  params: Record<string, unknown>;
  delay?: number; // Delay in milliseconds before executing this action
}

export interface SceneExecutionProgress {
  sceneId: string;
  total: number;
  completed: number;
  failed: number;
  current?: string;
}

