"use client";

import { useQuery } from "@tanstack/react-query";
import { DeviceCard } from "./DeviceCard";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export function DeviceList() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["devices"],
    queryFn: async () => {
      const response = await fetch("/api/devices");
      
      // Check content type before parsing
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Non-JSON response received:", text.substring(0, 200));
        throw new Error(`Server returned ${contentType || "unknown"} instead of JSON. Check server logs.`);
      }
      
      const responseData = await response.json();
      if (!response.ok) {
        const errorMsg = responseData.details || responseData.error || "Failed to fetch devices";
        console.error("API Error:", responseData);
        throw new Error(errorMsg);
      }
      return responseData.devices || [];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    const errorMessage = error instanceof Error ? error.message : "Failed to load devices";
    return (
      <Card className="p-6">
        <p className="text-destructive font-semibold mb-2">
          Failed to load devices
        </p>
        <p className="text-sm text-muted-foreground">
          {errorMessage}
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Check the browser console and server logs for more details.
        </p>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-muted-foreground text-center">
          No devices found. Add devices in Settings.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {data.map((device: any) => (
        <DeviceCard key={device.id} device={device} />
      ))}
    </div>
  );
}

