import { DeviceBase, type DeviceControlParams } from "./base";
import type { DeviceState, DeviceBrand } from "@/types/device";
import { Client } from "tplink-smarthome-api";

interface KasaDeviceConfig {
  host?: string;
  deviceId?: string;
  useCloud?: boolean;
}

export class KasaDevice extends DeviceBase {
  private client: Client;
  private host?: string;
  private deviceId?: string;
  private useCloud: boolean;
  private cloudUsername?: string;
  private cloudPassword?: string;
  private cloudLoggedIn: boolean = false;

  constructor(
    id: string,
    name: string,
    apiConfig: Record<string, unknown>
  ) {
    super(id, name, "kasa", apiConfig);
    const config = apiConfig as KasaDeviceConfig;
    this.client = new Client();
    this.host = config.host;
    this.deviceId = config.deviceId;
    this.useCloud = config.useCloud ?? false;
    // Get cloud credentials from environment if not in config
    this.cloudUsername = (config as any).cloudUsername || process.env.KASA_CLOUD_USERNAME;
    this.cloudPassword = (config as any).cloudPassword || process.env.KASA_CLOUD_PASSWORD;
  }

  private async ensureCloudLogin() {
    if (this.useCloud && !this.cloudLoggedIn && this.cloudUsername && this.cloudPassword) {
      try {
        // Check if login method exists
        if (typeof (this.client as any).login !== 'function') {
          throw new Error("Cloud API not available. Please use local network access or update tplink-smarthome-api library.");
        }
        
        await (this.client as any).login({
          username: this.cloudUsername,
          password: this.cloudPassword,
        });
        this.cloudLoggedIn = true;
        console.log("Logged into TP-Link cloud for device control");
      } catch (error) {
        throw new Error(`Failed to login to TP-Link cloud: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  private async getDevice() {
    await this.ensureCloudLogin();

    if (this.useCloud && this.deviceId) {
      // For cloud devices, use deviceId as the identifier
      return this.client.getDevice({ host: this.deviceId });
    } else if (this.host) {
      return this.client.getDevice({ host: this.host });
    } else {
      // Try to discover device
      const devices = await this.client.startDiscovery({
        deviceTypes: ["plug", "bulb"],
      });
      const device = devices.find((d) => d.id === this.id);
      if (!device) {
        throw new Error("Device not found");
      }
      return device;
    }
  }

  async getState(): Promise<DeviceState> {
    try {
      const device = await this.getDevice();
      const info = await device.getInfo();

      return {
        power: info.relay_state === 1,
        brightness: info.brightness || 0,
        color_temp: info.color_temp || 0,
      };
    } catch (error) {
      throw this.handleError(error, "getState");
    }
  }

  async setState(params: DeviceControlParams): Promise<boolean> {
    try {
      const device = await this.getDevice();

      if (params.power !== undefined) {
        await device.setPowerState(params.power);
      }
      if (params.brightness !== undefined) {
        await device.setBrightness(params.brightness as number);
      }
      if (params.color_temp !== undefined) {
        await device.setColorTemperature(params.color_temp as number);
      }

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

