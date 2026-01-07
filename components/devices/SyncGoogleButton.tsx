"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";

export function SyncGoogleButton() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    message: string;
    details?: string;
  } | null>(null);
  const queryClient = useQueryClient();

  const handleSync = async () => {
    if (!confirm(
      "This will sync your Google Home devices from Google Home Graph API.\n\n" +
      "⚠ Requirements:\n" +
      "• Google Cloud project with Home Graph API enabled\n" +
      "• OAuth 2.0 credentials configured\n" +
      "• Access token in .env.local (GOOGLE_HOME_ACCESS_TOKEN)\n" +
      "• Project ID in .env.local (GOOGLE_CLOUD_PROJECT_ID)\n\n" +
      "Continue?"
    )) {
      return;
    }

    setIsSyncing(true);
    setSyncResult(null);

    try {
      console.log("Calling /api/devices/sync/google...");
      const response = await fetch("/api/devices/sync/google", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);

      let data;
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Non-JSON response:", text);
        setSyncResult({
          success: false,
          message: "Server returned non-JSON response",
          details: `Status: ${response.status}. Response: ${text.substring(0, 300)}`,
        });
        return;
      }

      try {
        data = await response.json();
        console.log("Response data:", data);
      } catch (parseError) {
        console.error("Failed to parse JSON:", parseError);
        setSyncResult({
          success: false,
          message: "Failed to parse server response",
          details: `Parse error: ${parseError instanceof Error ? parseError.message : String(parseError)}`,
        });
        return;
      }

      if (response.ok) {
        setSyncResult({
          success: true,
          message: `Successfully synced ${data.synced} device${data.synced !== 1 ? "s" : ""}`,
          details: data.errors?.length > 0
            ? `Errors: ${data.errors.map((e: any) => e.device).join(", ")}`
            : undefined,
        });
        // Refresh the device list
        queryClient.invalidateQueries({ queryKey: ["devices"] });
      } else {
        setSyncResult({
          success: false,
          message: data.error || "Failed to sync devices",
          details: data.details || data.message || `HTTP ${response.status}`,
        });
      }
    } catch (error) {
      setSyncResult({
        success: false,
        message: "Failed to sync devices",
        details: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="outline" onClick={handleSync} disabled={isSyncing}>
        {isSyncing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Syncing...
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync Google Home
          </>
        )}
      </Button>
      {syncResult && (
        <Card
          className={`p-3 text-sm ${
            syncResult.success
              ? "bg-green-50 dark:bg-green-900/20 text-green-900 dark:text-green-100 border-green-200 dark:border-green-800"
              : "bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-100 border-red-200 dark:border-red-800"
          }`}
        >
          <p className="font-semibold">{syncResult.message}</p>
          {syncResult.details && (
            <p className="text-xs mt-1 opacity-80 whitespace-pre-line">{syncResult.details}</p>
          )}
        </Card>
      )}
    </div>
  );
}

