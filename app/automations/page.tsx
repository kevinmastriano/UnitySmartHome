import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";

export default async function AutomationsPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppLayout>
      <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Automations</h1>
            <p className="text-muted-foreground mt-2">
              Set up automated routines for your smart home
            </p>
          </div>

          <div className="rounded-lg border bg-card p-6">
            <p className="text-muted-foreground text-center">
              Automation management coming soon
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

