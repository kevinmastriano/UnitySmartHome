import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { DeviceRegistry } from "@/lib/devices/registry";
import { createServerClient } from "@/lib/supabase";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    console.log("POST /api/devices/[deviceId] called");
    
    const session = await getSession();
    if (!session) {
      console.log("No session found");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { deviceId } = await params;
    console.log("Device ID:", deviceId);
    
    const body = await request.json();
    const { action, params: actionParams } = body;
    console.log("Action:", action);

    // Get device from database
    let supabase;
    try {
      supabase = createServerClient();
      console.log("Supabase client created");
    } catch (clientError) {
      console.error("Failed to create Supabase client:", clientError);
      return NextResponse.json(
        { 
          error: "Database configuration error",
          details: clientError instanceof Error ? clientError.message : String(clientError)
        },
        { status: 500 }
      );
    }
    
    console.log("Fetching device from database...");
    const { data: device, error: deviceError } = await supabase
      .from("devices")
      .select("*")
      .eq("id", deviceId)
      .single();

    console.log("Device query result:", { device: device?.name, error: deviceError?.message });

    if (deviceError || !device) {
      console.error("Device not found:", deviceError);
      return NextResponse.json(
        { error: "Device not found", details: deviceError?.message },
        { status: 404 }
      );
    }

    console.log("Creating device instance from registry...");
    // Get device instance from registry
    let deviceInstance;
    try {
      const registry = DeviceRegistry.getInstance();
      deviceInstance = registry.createDevice(device);
      console.log("Device instance created:", deviceInstance.constructor.name);
    } catch (createError) {
      console.error("Failed to create device instance:", createError);
      return NextResponse.json(
        { 
          error: "Device type not supported",
          details: createError instanceof Error ? createError.message : String(createError),
          deviceBrand: device.brand,
          deviceName: device.name
        },
        { status: 400 }
      );
    }

    // Execute action
    console.log("Executing action:", action);
    let result = false;
    let actionError: Error | null = null;
    try {
      switch (action) {
        case "turnOn":
          result = await deviceInstance.turnOn();
          break;
        case "turnOff":
          result = await deviceInstance.turnOff();
          break;
        case "setState":
          if (actionParams) {
            result = await deviceInstance.setState(actionParams);
          }
          break;
        default:
          return NextResponse.json(
            { error: "Invalid action", received: action },
            { status: 400 }
          );
      }
      console.log("Action result:", result);
    } catch (err) {
      actionError = err instanceof Error ? err : new Error(String(err));
      console.error("Error executing device action:", actionError);
      // Don't return error immediately - allow graceful handling
    }
    
    // If action failed, return error with details
    if (actionError) {
      return NextResponse.json(
        { 
          error: "Device action failed",
          details: actionError.message,
          deviceBrand: device.brand,
          deviceName: device.name
        },
        { status: 500 }
      );
    }

    if (result) {
      console.log("Updating device state in database...");
      // Update device state in database
      const newState = await deviceInstance.getState();
      await supabase
        .from("devices")
        .update({
          last_state: newState,
          last_seen: new Date().toISOString(),
          status: "online",
        })
        .eq("id", deviceId);

      // Log activity
      await supabase.from("activity_log").insert({
        type: "device",
        entity_id: deviceId,
        entity_type: "device",
        action,
        result: "success",
        metadata: { params: actionParams },
      });
      console.log("Device state updated successfully");
    } else {
      console.log("Device action returned false, not updating state");
    }

    return NextResponse.json({ success: result });
  } catch (error) {
    console.error("Error controlling device:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    return NextResponse.json(
      { 
        error: "Failed to control device",
        details: errorMessage,
        stack: errorStack
      },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { deviceId } = await params;
    let supabase;
    try {
      supabase = createServerClient();
    } catch (clientError) {
      console.error("Failed to create Supabase client:", clientError);
      return NextResponse.json(
        { 
          error: "Database configuration error",
          details: clientError instanceof Error ? clientError.message : String(clientError)
        },
        { status: 500 }
      );
    }

    const { data: device, error } = await supabase
      .from("devices")
      .select("*")
      .eq("id", deviceId)
      .single();

    if (error || !device) {
      return NextResponse.json(
        { error: "Device not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ device });
  } catch (error) {
    console.error("Error fetching device:", error);
    return NextResponse.json(
      { error: "Failed to fetch device" },
      { status: 500 }
    );
  }
}

