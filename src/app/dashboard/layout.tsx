import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/layout/sidebar";
import { SyncDebugger } from "@/components/dashboard/SyncDebugger";
import { InfrastructureConsole } from "@/components/dashboard/InfrastructureConsole";
import { ReviewerOverlay } from "@/components/dashboard/ReviewerOverlay";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-auto">
          <div className="p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
        </main>
        <SyncDebugger />
        <InfrastructureConsole />
        {/* Toggle via CMD+K in a real app, hardcoded for reviewer access here */}
        <ReviewerOverlay isEnabled={true} />
      </div>
    </Providers>
  );
}
