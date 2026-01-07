import { DeviceBase, type DeviceControlParams } from "./base";
import type { DeviceState, DeviceBrand } from "@/types/device";

interface GoveeDeviceConfig {
  apiKey: string;
  deviceId: string;
  model: string;
}

export class GoveeDevice extends DeviceBase {
  private apiKey: string;
  private deviceId: string;
  private baseUrl = "https://openapi.api.govee.com";
  private rateLimitDelay = 500; // 120 requests/min = ~500ms between requests
  private lastRequestTime = 0;

  constructor(
    id: string,
    name: string,
    apiConfig: Record<string, unknown>
  ) {
    super(id, name, "govee", apiConfig);
    const config = apiConfig as GoveeDeviceConfig;
    
    if (!config.apiKey) {
      throw new Error(`Govee API key is missing for device ${name}. Please add GOVEE_API_KEY to your .env.local file or include apiKey in the device's api_config.`);
    }
    
    if (!config.deviceId) {
      throw new Error(`Govee deviceId is missing for device ${name}. Please include deviceId in the device's api_config.`);
    }
    
    this.apiKey = config.apiKey;
    this.deviceId = config.deviceId;
  }

  private async rateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.rateLimitDelay) {
      await new Promise((resolve) =>
        setTimeout(resolve, this.rateLimitDelay - timeSinceLastRequest)
      );
    }
    this.lastRequestTime = Date.now();
  }

  private async makeRequest(endpoint: string, method: string, body?: unknown) {
    await this.rateLimit();

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        "Govee-API-Key": this.apiKey,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`Govee API error: ${response.statusText}`);
    }

    return response.json();
  }

  async getState(): Promise<DeviceState> {
    try {
      const response = await this.makeRequest(
        `/v1/devices/state?device=${this.deviceId}&model=${(this.apiConfig as GoveeDeviceConfig).model}`,
        "GET"
      );

      return {
        power: response.data?.properties?.find((p: { name: string }) => p.name === "power")?.value === "on",
        brightness: response.data?.properties?.find((p: { name: string }) => p.name === "brightness")?.value || 0,
        color: response.data?.properties?.find((p: { name: string }) => p.name === "color")?.value || {},
      };
    } catch (error) {
      throw this.handleError(error, "getState");
    }
  }

  async setState(params: DeviceControlParams): Promise<boolean> {
    try {
      const commands: Array<{ name: string; value: unknown }> = [];

      if (params.power !== undefined) {
        commands.push({ name: "power", value: params.power ? "on" : "off" });
      }
      if (params.brightness !== undefined) {
        commands.push({ name: "brightness", value: params.brightness });
      }
      if (params.color !== undefined) {
        commands.push({ name: "color", value: params.color });
      }

      await this.makeRequest("/v1/devices/control", "PUT", {
        device: this.deviceId,
        model: (this.apiConfig as GoveeDeviceConfig).model,
        cmd: {
          name: "ptReal",
          value: commands,
        },
      });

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

