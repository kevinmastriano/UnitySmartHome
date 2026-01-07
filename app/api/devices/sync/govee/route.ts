import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase";

// Govee API endpoints - try both possible base URLs
const GOVEE_API_BASE_OPENAPI = "https://openapi.api.govee.com";
const GOVEE_API_BASE_DEVELOPER = "https://developer-api.govee.com";
const GOVEE_API_V1_OPENAPI = `${GOVEE_API_BASE_OPENAPI}/v1`;
const GOVEE_API_V1_DEVELOPER = `${GOVEE_API_BASE_DEVELOPER}/v1`;

interface GoveeApiDevice {
  device: string;
  model: string;
  deviceName: string;
  controllable: boolean;
  retrievable: boolean;
  supportCmds: string[];
}

interface GoveeApiResponse {
  code: number;
  message: string;
  data: {
    devices: GoveeApiDevice[];
  };
}

async function fetchGoveeDevices(apiKey: string): Promise<GoveeApiDevice[]> {
  // Try different possible endpoints for listing devices
  // Govee API documentation shows different endpoints, so we'll try multiple
  const endpoints = [
    `${GOVEE_API_V1_OPENAPI}/devices`,
    `${GOVEE_API_V1_DEVELOPER}/devices`,
    `${GOVEE_API_V1_OPENAPI}/devices/list`,
    `${GOVEE_API_V1_DEVELOPER}/devices/list`,
  ];
  
  let lastError: Error | null = null;
  
  for (const endpoint of endpoints) {
    console.log(`Trying endpoint: ${endpoint}`);
    console.log(`API Key present: ${!!apiKey}, length: ${apiKey?.length || 0}`);
  
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "Govee-API-Key": apiKey,
          "Content-Type": "application/json",
        },
      });

      console.log(`Govee API response status: ${response.status} ${response.statusText}`);
      console.log(`Response headers:`, Object.fromEntries(response.headers.entries()));

      const responseText = await response.text();
      console.log(`Govee API raw response (first 500 chars):`, responseText.substring(0, 500));

      // Parse JSON response even if HTTP status is not OK
      let data: GoveeApiResponse;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error(`Failed to parse Govee API response as JSON:`, parseError);
        if (!response.ok) {
          lastError = new Error(`Govee API HTTP error: ${response.status} ${response.statusText} - ${responseText.substring(0, 200)}`);
          continue;
        }
        lastError = new Error(`Govee API returned invalid JSON: ${responseText.substring(0, 200)}`);
        continue;
      }

      console.log(`Govee API response code: ${data.code}, message: ${data.message}`);
      console.log(`Devices found: ${data.data?.devices?.length || 0}`);
      
      // Check the API response code (Govee API uses code field, not HTTP status)
      if (data.code === 200) {
        return data.data?.devices || [];
      } else {
        // If code is not 200, try next endpoint
        lastError = new Error(`Govee API error: ${data.message || 'Unknown error'} (code: ${data.code})`);
        console.log(`Endpoint ${endpoint} returned code ${data.code}, trying next endpoint...`);
        continue;
      }
    } catch (error) {
      console.error(`Error with endpoint ${endpoint}:`, error);
      lastError = error instanceof Error ? error : new Error(String(error));
      continue;
    }
  }
  
  // If we get here, all endpoints failed
  console.error("All endpoints failed. Last error:", lastError);
  throw lastError || new Error("Failed to fetch devices from Govee API: All endpoints returned errors");
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/devices/sync/govee called");
    
    const session = await getSession();
    if (!session) {
      console.log("No session found");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const apiKey = process.env.GOVEE_API_KEY;
    if (!apiKey) {
      console.error("Govee API key not found in environment variables");
      return NextResponse.json(
        { error: "Govee API key not configured. Please add GOVEE_API_KEY to your .env.local file." },
        { status: 400 }
      );
    }

    console.log("Fetching devices from Govee API...");
    let goveeDevices: GoveeApiDevice[];
    try {
      goveeDevices = await fetchGoveeDevices(apiKey);
      console.log(`Found ${goveeDevices.length} Govee devices`);
    } catch (apiError) {
      console.error("Error fetching devices from Govee API:", apiError);
      return NextResponse.json(
        {
          error: "Failed to fetch devices from Govee API",
          details: apiError instanceof Error ? apiError.message : String(apiError),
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

    const syncedDevices = [];
    const errors = [];

    // Get all existing Govee devices to check for matches
    const { data: existingGoveeDevices } = await supabase
      .from("devices")
      .select("id, api_config")
      .eq("brand", "govee");

    const existingDeviceMap = new Map<string, string>();
    if (existingGoveeDevices) {
      for (const device of existingGoveeDevices) {
        const deviceId = (device.api_config as any)?.deviceId;
        if (deviceId) {
          existingDeviceMap.set(deviceId, device.id);
        }
      }
    }

    for (const goveeDevice of goveeDevices) {
      try {
        const existingDeviceId = existingDeviceMap.get(goveeDevice.device);
        let deviceId: string;

        if (existingDeviceId) {
          // Update existing device
          deviceId = existingDeviceId;
          const { error: updateError } = await supabase
            .from("devices")
            .update({
              name: goveeDevice.deviceName,
              api_config: {
                deviceId: goveeDevice.device,
                model: goveeDevice.model,
              },
              capabilities: goveeDevice.supportCmds || [],
              updated_at: new Date().toISOString(),
            })
            .eq("id", deviceId);

          if (updateError) {
            throw updateError;
          }
          console.log(`Updated device: ${goveeDevice.deviceName}`);
        } else {
          // Create new device
          const { data: newDevice, error: insertError } = await supabase
            .from("devices")
            .insert({
              name: goveeDevice.deviceName,
              type: "light", // Default to light, can be updated later
              brand: "govee",
              room_id: defaultRoomId,
              status: "unknown",
              api_config: {
                deviceId: goveeDevice.device,
                model: goveeDevice.model,
              },
              capabilities: goveeDevice.supportCmds || [],
            })
            .select("id")
            .single();

          if (insertError) {
            throw insertError;
          }
          deviceId = newDevice.id;
          console.log(`Created device: ${goveeDevice.deviceName}`);
        }

        syncedDevices.push({
          id: deviceId,
          name: goveeDevice.deviceName,
          deviceId: goveeDevice.device,
          model: goveeDevice.model,
        });
      } catch (error) {
        console.error(`Error syncing device ${goveeDevice.deviceName}:`, error);
        errors.push({
          device: goveeDevice.deviceName,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return NextResponse.json({
      success: true,
      synced: syncedDevices.length,
      total: goveeDevices.length,
      devices: syncedDevices,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Unexpected error syncing Govee devices:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    return NextResponse.json(
      {
        error: "Failed to sync Govee devices",
        details: errorMessage,
        stack: errorStack,
      },
      { status: 500 }
    );
  }
}

