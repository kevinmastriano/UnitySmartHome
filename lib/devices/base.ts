import type { Device, DeviceState, DeviceBrand } from "@/types/device";

export interface DeviceControlParams {
  [key: string]: unknown;
}

export interface BaseDevice {
  id: string;
  name: string;
  brand: DeviceBrand;
  getState(): Promise<DeviceState>;
  setState(params: DeviceControlParams): Promise<boolean>;
  turnOn(): Promise<boolean>;
  turnOff(): Promise<boolean>;
  isOnline(): Promise<boolean>;
}

export abstract class DeviceBase implements BaseDevice {
  constructor(
    public id: string,
    public name: string,
    public brand: DeviceBrand,
    protected apiConfig: Record<string, unknown>
  ) {}

  abstract getState(): Promise<DeviceState>;
  abstract setState(params: DeviceControlParams): Promise<boolean>;
  abstract turnOn(): Promise<boolean>;
  abstract turnOff(): Promise<boolean>;
  abstract isOnline(): Promise<boolean>;

  protected async handleError(error: unknown, operation: string): Promise<never> {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[${this.brand}] Error in ${operation}:`, errorMessage);
    throw new Error(`Failed to ${operation}: ${errorMessage}`);
  }
}

