"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Power, Loader2 } from "lucide-react";
import type { Device } from "@/types/device";
import { cn } from "@/lib/utils";

interface DeviceCardProps {
  device: Device;
}

export function DeviceCard({ device }: DeviceCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isOn, setIsOn] = useState(
    device.last_state?.power === true || device.status === "online"
  );

  const handleToggle = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/devices/${device.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isOn ? "turnOff" : "turnOn",
        }),
      });

      if (response.ok) {
        setIsOn(!isOn);
      }
    } catch (error) {
      console.error("Failed to toggle device:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const statusColor =
    device.status === "online"
      ? "bg-green-500"
      : device.status === "offline"
      ? "bg-red-500"
      : "bg-gray-500";

  return (
    <Card className="relative">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg">{device.name}</CardTitle>
            <CardDescription className="mt-1 capitalize">
              {device.brand} • {device.type}
            </CardDescription>
          </div>
          <div
            className={cn(
              "h-3 w-3 rounded-full",
              statusColor
            )}
            title={device.status}
          />
        </div>
      </CardHeader>
      <CardContent>
        <Button
          onClick={handleToggle}
          disabled={isLoading || device.status !== "online"}
          className="w-full"
          variant={isOn ? "default" : "outline"}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Power className="h-4 w-4 mr-2" />
          )}
          {isOn ? "Turn Off" : "Turn On"}
        </Button>
      </CardContent>
    </Card>
  );
}

