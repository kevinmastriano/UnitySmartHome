export type DeviceBrand = "govee" | "kasa" | "tuya" | "sonos" | "google";

export type DeviceType =
  | "light"
  | "switch"
  | "scene_controller"
  | "speaker"
  | "other";

export type DeviceStatus = "online" | "offline" | "unknown";

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  brand: DeviceBrand;
  room_id: string | null;
  status: DeviceStatus;
  last_seen: string | null;
  last_state: Record<string, unknown> | null;
  capabilities: string[];
  api_config: Record<string, unknown>;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DeviceState {
  [key: string]: unknown;
}

export interface DeviceControlAction {
  deviceId: string;
  action: string;
  params?: Record<string, unknown>;
}

