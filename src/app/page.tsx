import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, CheckCircle2, Users, Zap, Shield, BarChart3 } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold tracking-tight">TaskForge</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" render={<Link href="/login" />}>
              Sign In
            </Button>
            <Button render={<Link href="/register" />}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-24 md:py-32 px-6">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border bg-muted text-sm text-muted-foreground">
              <Zap className="h-3.5 w-3.5" />
              Built for high-performance teams
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
              Ship faster with
              <span className="block bg-gradient-to-r from-chart-1 to-chart-5 bg-clip-text text-transparent">
                TaskForge
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Enterprise-grade task management with role-based access control,
              drag-and-drop Kanban boards, and real-time analytics.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" render={<Link href="/register" />}>
                Start for Free
              </Button>
              <Button size="lg" variant="outline" render={<Link href="/login" />}>
                Sign In
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3 p-6 rounded-xl border bg-card">
                <div className="h-10 w-10 rounded-lg bg-chart-1/10 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-chart-1" />
                </div>
                <h3 className="font-semibold">Kanban Boards</h3>
                <p className="text-sm text-muted-foreground">
                  Drag-and-drop task management with real-time status updates
                  and optimistic UI transitions.
                </p>
              </div>
              <div className="space-y-3 p-6 rounded-xl border bg-card">
                <div className="h-10 w-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-chart-2" />
                </div>
                <h3 className="font-semibold">Role-Based Access</h3>
                <p className="text-sm text-muted-foreground">
                  Fine-grained RBAC with Admin and Member roles. Each user sees
                  only what they should.
                </p>
              </div>
              <div className="space-y-3 p-6 rounded-xl border bg-card">
                <div className="h-10 w-10 rounded-lg bg-chart-4/10 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-chart-4" />
                </div>
                <h3 className="font-semibold">Live Analytics</h3>
                <p className="text-sm text-muted-foreground">
                  Interactive charts powered by Recharts. Track task status,
                  priorities, and overdue items.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Users className="h-8 w-8 mx-auto text-muted-foreground" />
            <h2 className="text-2xl font-bold">Ready to supercharge your team?</h2>
            <p className="text-muted-foreground">
              Join teams who ship 2x faster with TaskForge.
            </p>
            <Button size="lg" render={<Link href="/register" />}>
              Create Your Workspace
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-sm text-muted-foreground">
          <span>&copy; {new Date().getFullYear()} TaskForge. All rights reserved.</span>
          <span>Built with Next.js, Prisma & Auth.js</span>
        </div>
      </footer>
    </div>
  );
}
