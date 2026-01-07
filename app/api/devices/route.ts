import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    console.log("API route called: GET /api/devices");
    
    let session;
    try {
      session = await getSession();
    } catch (sessionError) {
      console.error("Error getting session:", sessionError);
      return NextResponse.json(
        { 
          error: "Session error",
          details: sessionError instanceof Error ? sessionError.message : String(sessionError)
        },
        { status: 500 }
      );
    }
    if (!session) {
      console.log("No session found, returning 401");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("Session validated, creating Supabase client...");
    let supabase;
    try {
      supabase = createServerClient();
      console.log("Supabase client created successfully");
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
    
    console.log("Querying devices from database...");
    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .order("name", { ascending: true });

    console.log("Query result:", { dataCount: data?.length, error: error?.message });

    if (error) {
      console.error("Supabase query error:", error);
      return NextResponse.json(
        { 
          error: "Database query failed",
          details: error.message,
          code: error.code
        },
        { status: 500 }
      );
    }

    console.log("Successfully fetched devices:", data?.length);
    return NextResponse.json({ devices: data || [] });
  } catch (error) {
    console.error("Unexpected error in GET /api/devices:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    
    // Always return JSON, never HTML
    return NextResponse.json(
      { 
        error: "Failed to fetch devices",
        details: errorMessage,
        stack: errorStack
      },
      { status: 500 }
    );
  }
}

