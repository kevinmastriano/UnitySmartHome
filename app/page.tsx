import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppLayout>
      <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Welcome to your Smart Home Portal
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border bg-card p-6">
              <h2 className="text-lg font-semibold">Devices</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Manage and control your smart devices
              </p>
            </div>

            <div className="rounded-lg border bg-card p-6">
              <h2 className="text-lg font-semibold">Scenes</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Create and execute scenes
              </p>
            </div>

            <div className="rounded-lg border bg-card p-6">
              <h2 className="text-lg font-semibold">Automations</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Set up automated routines
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
