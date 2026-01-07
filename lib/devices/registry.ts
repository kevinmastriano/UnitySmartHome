import type { Device, DeviceBrand } from "@/types/device";
import { GoveeDevice } from "./govee";
import { KasaDevice } from "./kasa";
import { GoogleHomeDevice } from "./google";
import { DeviceBase } from "./base";

export class DeviceRegistry {
  private static instance: DeviceRegistry;
  private devices: Map<string, DeviceBase> = new Map();

  private constructor() {}

  static getInstance(): DeviceRegistry {
    if (!DeviceRegistry.instance) {
      DeviceRegistry.instance = new DeviceRegistry();
    }
    return DeviceRegistry.instance;
  }

  createDevice(device: Device): DeviceBase {
    const existing = this.devices.get(device.id);
    if (existing) {
      return existing;
    }

    let deviceInstance: DeviceBase;

    switch (device.brand) {
      case "govee":
        // Merge API key from environment if not in device config
        const goveeConfig = { ...device.api_config };
        if (!goveeConfig.apiKey && process.env.GOVEE_API_KEY) {
          goveeConfig.apiKey = process.env.GOVEE_API_KEY;
        }
        deviceInstance = new GoveeDevice(
          device.id,
          device.name,
          goveeConfig
        );
        break;
      case "kasa":
        deviceInstance = new KasaDevice(
          device.id,
          device.name,
          device.api_config
        );
        break;
      case "tuya":
        // TODO: Implement TuyaDevice
        throw new Error("Tuya devices not yet implemented");
      case "sonos":
        // TODO: Implement SonosDevice
        throw new Error("Sonos devices not yet implemented");
      case "google":
        deviceInstance = new GoogleHomeDevice(
          device.id,
          device.name,
          device.api_config
        );
        break;
      default:
        throw new Error(`Unsupported device brand: ${device.brand}`);
    }

    this.devices.set(device.id, deviceInstance);
    return deviceInstance;
  }

  getDevice(deviceId: string): DeviceBase | undefined {
    return this.devices.get(deviceId);
  }

  removeDevice(deviceId: string): void {
    this.devices.delete(deviceId);
  }

  clear(): void {
    this.devices.clear();
  }
}

