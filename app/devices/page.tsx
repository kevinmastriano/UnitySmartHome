import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { DeviceList } from "@/components/shared/DeviceList";
import { SyncGoveeButton } from "@/components/devices/SyncGoveeButton";
import { SyncKasaButton } from "@/components/devices/SyncKasaButton";
import { SyncGoogleButton } from "@/components/devices/SyncGoogleButton";

export default async function DevicesPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppLayout>
      <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Devices</h1>
              <p className="text-muted-foreground mt-2">
                Manage and control your smart home devices
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <SyncGoogleButton />
              <SyncKasaButton />
              <SyncGoveeButton />
            </div>
          </div>

          <DeviceList />
        </div>
      </div>
    </AppLayout>
  );
}

