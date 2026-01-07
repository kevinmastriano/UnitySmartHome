import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase";
import { Client } from "tplink-smarthome-api";

interface KasaDiscoveredDevice {
  id: string;
  alias: string;
  host: string;
  deviceType: string;
  model: string;
  mac: string;
}

async function discoverKasaDevices(useCloud: boolean = false, cloudUsername?: string, cloudPassword?: string): Promise<KasaDiscoveredDevice[]> {
  console.log(`Starting Kasa device discovery (cloud: ${useCloud})...`);
  
  const client = new Client();
  const discoveredDevices: KasaDiscoveredDevice[] = [];

  try {
    if (useCloud && cloudUsername && cloudPassword) {
      console.log("Cloud discovery requested...");
      console.log("Checking if cloud API is available in tplink-smarthome-api...");
      
      // Check if cloud methods are available
      const hasLogin = typeof (client as any).login === 'function';
      const hasGetDeviceList = typeof (client as any).getDeviceList === 'function' || typeof (client as any).getDevices === 'function';
      
      if (!hasLogin || !hasGetDeviceList) {
        console.warn("Cloud API methods not available in tplink-smarthome-api v5.0.0");
        throw new Error(
          "Cloud discovery is not supported by the current version of tplink-smarthome-api.\n\n" +
          "Options:\n" +
          "1. Use local network discovery (devices must be on same network)\n" +
          "2. For remote access, use port forwarding/VPN to access devices on your local network\n" +
          "3. Check if a newer version of tplink-smarthome-api supports cloud access"
        );
      }

      try {
        // Login to TP-Link cloud
        await (client as any).login({
          username: cloudUsername,
          password: cloudPassword,
        });
        console.log("Successfully logged into TP-Link cloud");

        // Get devices from cloud
        const getDeviceList = (client as any).getDeviceList || (client as any).getDevices;
        const cloudDevices = await getDeviceList.call(client);
        console.log(`Found ${cloudDevices.length} devices in TP-Link cloud`);

        for (const device of cloudDevices) {
          try {
            const info = await device.getInfo();
            discoveredDevices.push({
              id: device.deviceId || device.id || device.host,
              alias: device.alias || info.alias || "Unknown Kasa Device",
              host: device.host || device.deviceId || "", // Cloud devices may not have local IP
              deviceType: device.deviceType || info.device_type || "plug",
              model: info.model || info.deviceModel || "Unknown",
              mac: info.mac || device.mac || "",
            });
            console.log(`Discovered cloud device: ${device.alias || device.deviceId}`);
          } catch (error) {
            console.error(`Error getting info for cloud device:`, error);
            // Still add device with basic info
            discoveredDevices.push({
              id: device.deviceId || device.id || "unknown",
              alias: device.alias || "Unknown Kasa Device",
              host: device.host || device.deviceId || "",
              deviceType: device.deviceType || "plug",
              model: "Unknown",
              mac: device.mac || "",
            });
          }
        }

        return discoveredDevices;
      } catch (cloudError) {
        console.error("Cloud discovery failed:", cloudError);
        throw new Error(`Cloud discovery failed: ${cloudError instanceof Error ? cloudError.message : String(cloudError)}`);
      }
    }

    console.log("Starting local network discovery...");
    // Discover devices on local network (UDP broadcast)
    // startDiscovery returns a promise that resolves with an array of devices
    const devices = await client.startDiscovery({
      deviceTypes: ["plug", "bulb", "switch", "strip"],
      discoveryTimeout: 10000, // 10 seconds
    });

    console.log(`Found ${devices.length} Kasa devices on local network`);

    // Ensure devices is an array
    if (!Array.isArray(devices)) {
      console.error("Discovery returned non-array:", typeof devices, devices);
      throw new Error(`Discovery returned invalid format: expected array, got ${typeof devices}`);
    }

    for (const device of devices) {
      try {
        // Get device info to determine type
        const info = await device.getInfo();
        
        discoveredDevices.push({
          id: device.id || device.host,
          alias: device.alias || info.alias || "Unknown Kasa Device",
          host: device.host,
          deviceType: device.deviceType || info.device_type || "plug",
          model: info.model || info.deviceModel || "Unknown",
          mac: info.mac || device.mac || "",
        });

        console.log(`Discovered: ${device.alias || device.host} (${device.host})`);
      } catch (error) {
        console.error(`Error getting info for device ${device.host}:`, error);
        // Still add device with basic info
        discoveredDevices.push({
          id: device.id || device.host,
          alias: device.alias || device.host,
          host: device.host,
          deviceType: device.deviceType || "plug",
          model: "Unknown",
          mac: device.mac || "",
        });
      }
    }

    return discoveredDevices;
  } catch (error) {
    console.error("Error during Kasa device discovery:", error);
    throw error;
  }
}

function mapKasaDeviceType(deviceType: string): string {
  const typeMap: Record<string, string> = {
    plug: "switch",
    bulb: "light",
    switch: "switch",
    strip: "light",
  };
  return typeMap[deviceType.toLowerCase()] || "other";
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/devices/sync/kasa called");
    
    const session = await getSession();
    if (!session) {
      console.log("No session found");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { 
      useCloud = false, 
      cloudUsername = process.env.KASA_CLOUD_USERNAME,
      cloudPassword = process.env.KASA_CLOUD_PASSWORD 
    } = body;

    // If cloud is requested but credentials are missing, try environment variables
    if (useCloud && !cloudUsername && !cloudPassword) {
      console.log("Cloud requested but no credentials provided, checking environment variables...");
      if (!process.env.KASA_CLOUD_USERNAME || !process.env.KASA_CLOUD_PASSWORD) {
        return NextResponse.json(
          {
            error: "Cloud discovery requires TP-Link account credentials",
            details: "Please provide cloudUsername and cloudPassword, or set KASA_CLOUD_USERNAME and KASA_CLOUD_PASSWORD in your .env.local file",
          },
          { status: 400 }
        );
      }
    }

    console.log("Starting Kasa device discovery...");
    let kasaDevices: KasaDiscoveredDevice[];
    try {
      kasaDevices = await discoverKasaDevices(useCloud, cloudUsername, cloudPassword);
      console.log(`Discovered ${kasaDevices.length} Kasa devices`);
    } catch (discoveryError) {
      console.error("Error discovering Kasa devices:", discoveryError);
      return NextResponse.json(
        {
          error: "Failed to discover Kasa devices",
          details: discoveryError instanceof Error ? discoveryError.message : String(discoveryError),
        },
        { status: 500 }
      );
    }

    let supabase;
    try {
      supabase = createServerClient();
      console.log("Supabase client created");
    } catch (clientError) {
      console.error("Failed to create Supabase client:", clientError);
      return NextResponse.json(
        {
          error: "Database configuration error",
          details: clientError instanceof Error ? clientError.message : String(clientError),
        },
        { status: 500 }
      );
    }
    
    // Get existing rooms to assign devices
    console.log("Fetching rooms from database...");
    const { data: rooms, error: roomsError } = await supabase.from("rooms").select("id, name");
    if (roomsError) {
      console.error("Error fetching rooms:", roomsError);
    }
    const defaultRoomId = rooms?.[0]?.id || null;
    console.log(`Default room ID: ${defaultRoomId}`);

    // Get all existing Kasa devices to check for matches
    const { data: existingKasaDevices } = await supabase
      .from("devices")
      .select("id, api_config")
      .eq("brand", "kasa");

    const existingDeviceMap = new Map<string, string>();
    if (existingKasaDevices) {
      for (const device of existingKasaDevices) {
        const host = (device.api_config as any)?.host;
        const deviceId = (device.api_config as any)?.deviceId;
        if (host) {
          existingDeviceMap.set(host, device.id);
        }
        if (deviceId) {
          existingDeviceMap.set(deviceId, device.id);
        }
      }
    }

    const syncedDevices = [];
    const errors = [];

    for (const kasaDevice of kasaDevices) {
      try {
        const existingDeviceId = existingDeviceMap.get(kasaDevice.host) || existingDeviceMap.get(kasaDevice.id);
        let deviceId: string;

        if (existingDeviceId) {
          // Update existing device
          deviceId = existingDeviceId;
          const { error: updateError } = await supabase
            .from("devices")
            .update({
              name: kasaDevice.alias,
              type: mapKasaDeviceType(kasaDevice.deviceType),
              api_config: {
                host: kasaDevice.host,
                deviceId: kasaDevice.id,
                useCloud: useCloud,
              },
              metadata: {
                model: kasaDevice.model,
                mac: kasaDevice.mac,
                deviceType: kasaDevice.deviceType,
              },
              updated_at: new Date().toISOString(),
            })
            .eq("id", deviceId);

          if (updateError) {
            throw updateError;
          }
          console.log(`Updated device: ${kasaDevice.alias}`);
        } else {
          // Create new device
          const { data: newDevice, error: insertError } = await supabase
            .from("devices")
            .insert({
              name: kasaDevice.alias,
              type: mapKasaDeviceType(kasaDevice.deviceType),
              brand: "kasa",
              room_id: defaultRoomId,
              status: "unknown",
              api_config: {
                host: kasaDevice.host,
                deviceId: kasaDevice.id,
                useCloud: useCloud,
              },
              metadata: {
                model: kasaDevice.model,
                mac: kasaDevice.mac,
                deviceType: kasaDevice.deviceType,
              },
            })
            .select("id")
            .single();

          if (insertError) {
            throw insertError;
          }
          deviceId = newDevice.id;
          console.log(`Created device: ${kasaDevice.alias}`);
        }

        syncedDevices.push({
          id: deviceId,
          name: kasaDevice.alias,
          host: kasaDevice.host,
          model: kasaDevice.model,
        });
      } catch (error) {
        console.error(`Error syncing device ${kasaDevice.alias}:`, error);
        errors.push({
          device: kasaDevice.alias,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return NextResponse.json({
      success: true,
      synced: syncedDevices.length,
      total: kasaDevices.length,
      devices: syncedDevices,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Unexpected error syncing Kasa devices:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    return NextResponse.json(
      {
        error: "Failed to sync Kasa devices",
        details: errorMessage,
        stack: errorStack,
      },
      { status: 500 }
    );
  }
}

