import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase";

interface GoogleHomeDevice {
  id: string;
  name: string;
  type: string;
  traits: string[];
  roomHint?: string;
}

export async function POST(request: NextRequest) {
  try {
    console.log("POST /api/devices/sync/google called");
    
    const session = await getSession();
    if (!session) {
      console.log("No session found");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const accessToken = process.env.GOOGLE_HOME_ACCESS_TOKEN;
    const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;

    if (!accessToken || !projectId) {
      return NextResponse.json(
        {
          error: "Google Home API not configured",
          details: "Please set up Google Cloud project and add GOOGLE_HOME_ACCESS_TOKEN and GOOGLE_CLOUD_PROJECT_ID to your .env.local file.\n\n" +
            "Setup steps:\n" +
            "1. Create a Google Cloud project\n" +
            "2. Enable Home Graph API\n" +
            "3. Set up OAuth 2.0 credentials\n" +
            "4. Get access token via OAuth flow\n" +
            "5. Add tokens to .env.local",
        },
        { status: 400 }
      );
    }

    console.log("Fetching devices from Google Home Graph API...");
    
    // Query Home Graph API for devices
    const response = await fetch(
      `https://homegraph.googleapis.com/v1/devices:query`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agentUserId: projectId,
          requestId: `sync-${Date.now()}`,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Google Home API error:", errorText);
      return NextResponse.json(
        {
          error: "Failed to fetch devices from Google Home API",
          details: `HTTP ${response.status}: ${errorText.substring(0, 200)}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    const googleDevices: GoogleHomeDevice[] = data.devices || [];

    console.log(`Found ${googleDevices.length} Google Home devices`);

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
    const { data: rooms } = await supabase.from("rooms").select("id, name");
    const defaultRoomId = rooms?.[0]?.id || null;

    // Get all existing Google devices
    const { data: existingGoogleDevices } = await supabase
      .from("devices")
      .select("id, api_config")
      .eq("brand", "google");

    const existingDeviceMap = new Map<string, string>();
    if (existingGoogleDevices) {
      for (const device of existingGoogleDevices) {
        const deviceId = (device.api_config as any)?.deviceId;
        if (deviceId) {
          existingDeviceMap.set(deviceId, device.id);
        }
      }
    }

    const syncedDevices = [];
    const errors = [];

    for (const googleDevice of googleDevices) {
      try {
        const existingDeviceId = existingDeviceMap.get(googleDevice.id);
        let deviceId: string;

        // Map Google device types to our device types
        const deviceType = googleDevice.traits?.includes("OnOff") 
          ? "switch" 
          : googleDevice.traits?.includes("Brightness")
          ? "light"
          : "other";

        if (existingDeviceId) {
          // Update existing device
          deviceId = existingDeviceId;
          const { error: updateError } = await supabase
            .from("devices")
            .update({
              name: googleDevice.name,
              type: deviceType,
              api_config: {
                deviceId: googleDevice.id,
              },
              capabilities: googleDevice.traits || [],
              metadata: {
                roomHint: googleDevice.roomHint,
              },
              updated_at: new Date().toISOString(),
            })
            .eq("id", deviceId);

          if (updateError) {
            throw updateError;
          }
          console.log(`Updated device: ${googleDevice.name}`);
        } else {
          // Create new device
          const { data: newDevice, error: insertError } = await supabase
            .from("devices")
            .insert({
              name: googleDevice.name,
              type: deviceType,
              brand: "google",
              room_id: defaultRoomId,
              status: "unknown",
              api_config: {
                deviceId: googleDevice.id,
              },
              capabilities: googleDevice.traits || [],
              metadata: {
                roomHint: googleDevice.roomHint,
              },
            })
            .select("id")
            .single();

          if (insertError) {
            throw insertError;
          }
          deviceId = newDevice.id;
          console.log(`Created device: ${googleDevice.name}`);
        }

        syncedDevices.push({
          id: deviceId,
          name: googleDevice.name,
          deviceId: googleDevice.id,
          type: deviceType,
        });
      } catch (error) {
        console.error(`Error syncing device ${googleDevice.name}:`, error);
        errors.push({
          device: googleDevice.name,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return NextResponse.json({
      success: true,
      synced: syncedDevices.length,
      total: googleDevices.length,
      devices: syncedDevices,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Unexpected error syncing Google Home devices:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    return NextResponse.json(
      {
        error: "Failed to sync Google Home devices",
        details: errorMessage,
        stack: errorStack,
      },
      { status: 500 }
    );
  }
}

