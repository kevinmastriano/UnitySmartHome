import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { validatePasscode, createSessionToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const { passcode } = await request.json();

    if (!passcode || typeof passcode !== "string") {
      return NextResponse.json(
        { success: false, error: "Passcode is required" },
        { status: 400 }
      );
    }

    // Get client IP for rate limiting
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0] ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // Validate passcode with rate limiting
    const validation = await validatePasscode(passcode, ipAddress);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 401 }
      );
    }

    // Create session
    const sessionToken = createSessionToken();
    const cookieStore = await cookies();

    // Set session cookie (httpOnly, secure in production, 24 hours)
    cookieStore.set("smart-home-session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60, // 24 hours
      path: "/",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Auth error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error details:", { errorMessage, errorStack });
    return NextResponse.json(
      { 
        success: false, 
        error: "Internal server error",
        details: process.env.NODE_ENV === "development" ? errorMessage : undefined
      },
      { status: 500 }
    );
  }
}

