import { DeviceBase, type DeviceControlParams } from "./base";
import type { DeviceState, DeviceBrand } from "@/types/device";

interface GoogleHomeDeviceConfig {
  deviceId: string;
  accessToken?: string;
  refreshToken?: string;
  projectId?: string;
}

export class GoogleHomeDevice extends DeviceBase {
  private deviceId: string;
  private accessToken?: string;
  private refreshToken?: string;
  private projectId?: string;
  private apiBase = "https://homegraph.googleapis.com/v1";

  constructor(
    id: string,
    name: string,
    apiConfig: Record<string, unknown>
  ) {
    super(id, name, "google", apiConfig);
    const config = apiConfig as GoogleHomeDeviceConfig;
    
    if (!config.deviceId) {
      throw new Error(`Google Home deviceId is missing for device ${name}. Please include deviceId in the device's api_config.`);
    }
    
    this.deviceId = config.deviceId;
    this.accessToken = config.accessToken || process.env.GOOGLE_HOME_ACCESS_TOKEN;
    this.refreshToken = config.refreshToken || process.env.GOOGLE_HOME_REFRESH_TOKEN;
    this.projectId = config.projectId || process.env.GOOGLE_CLOUD_PROJECT_ID;
  }

  private async getAccessToken(): Promise<string> {
    if (!this.accessToken) {
      throw new Error("Google Home access token is required. Please set GOOGLE_HOME_ACCESS_TOKEN in your .env.local file or configure OAuth.");
    }
    return this.accessToken;
  }

  private async makeRequest(endpoint: string, method: string, body?: unknown) {
    const token = await this.getAccessToken();
    
    const response = await fetch(`${this.apiBase}${endpoint}`, {
      method,
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Google Home API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  async getState(): Promise<DeviceState> {
    try {
      // Query device state from Home Graph API
      const response = await this.makeRequest(
        `/devices/${this.deviceId}:query`,
        "POST",
        {
          agentUserId: this.deviceId,
          requestId: `req-${Date.now()}`,
        }
      );

      return {
        power: response.states?.on || false,
        brightness: response.states?.brightness || 0,
        color: response.states?.color || {},
      };
    } catch (error) {
      throw this.handleError(error, "getState");
    }
  }

  async setState(params: DeviceControlParams): Promise<boolean> {
    try {
      const commands: any[] = [];

      if (params.power !== undefined) {
        commands.push({
          on: params.power,
        });
      }
      if (params.brightness !== undefined) {
        commands.push({
          brightness: params.brightness,
        });
      }
      if (params.color !== undefined) {
        commands.push({
          color: params.color,
        });
      }

      await this.makeRequest(
        `/devices/${this.deviceId}:execute`,
        "POST",
        {
          agentUserId: this.deviceId,
          requestId: `req-${Date.now()}`,
          commands: commands,
        }
      );

      return true;
    } catch (error) {
      throw this.handleError(error, "setState");
    }
  }

  async turnOn(): Promise<boolean> {
    return this.setState({ power: true });
  }

  async turnOff(): Promise<boolean> {
    return this.setState({ power: false });
  }

  async isOnline(): Promise<boolean> {
    try {
      await this.getState();
      return true;
    } catch {
      return false;
    }
  }
}

