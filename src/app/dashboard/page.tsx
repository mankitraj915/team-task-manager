"use client";

import { useEffect, useState, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from "recharts";
import {
  ListTodo,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Terminal,
  Users,
} from "lucide-react";
import { getRecentAuditLogs } from "./actions";
import { TeamCapacityHeatmap } from "@/components/dashboard/TeamCapacityHeatmap";
import { useSyncBus } from "@/hooks/useSyncBus";

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  project: { id: string; name: string };
  assignee: { id: string; name: string; email: string } | null;
}

const STATUS_COLORS = ["#f97316", "#3b82f6", "#22c55e"];
const PRIORITY_COLORS: Record<string, string> = {
  LOW: "#6b7280",
  MEDIUM: "#3b82f6",
  HIGH: "#f97316",
  URGENT: "#ef4444",
};

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((d) => setTasks(d.tasks || []))
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  }, []);

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "DONE").length;
  const overdue = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "DONE"
  ).length;
  const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;

  const statusData = [
    { name: "To Do", value: tasks.filter((t) => t.status === "TODO").length },
    { name: "In Progress", value: inProgress },
    { name: "Done", value: completed },
  ].filter((d) => d.value > 0);

  const priorityData = ["LOW", "MEDIUM", "HIGH", "URGENT"]
    .map((p) => ({
      name: p.charAt(0) + p.slice(1).toLowerCase(),
      count: tasks.filter((t) => t.priority === p).length,
      fill: PRIORITY_COLORS[p],
    }))
    .filter((d) => d.count > 0);

  const atRiskTasks = tasks.filter(
    (t) =>
      t.status !== "DONE" &&
      (t.priority === "HIGH" ||
        t.priority === "URGENT" ||
        (t.dueDate && new Date(t.dueDate) < new Date()))
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Overview of your team&apos;s progress and task metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tasks"
          value={total}
          icon={ListTodo}
          color="text-chart-1"
          bg="bg-chart-1/10"
        />
        <StatCard
          title="In Progress"
          value={inProgress}
          icon={Clock}
          color="text-chart-2"
          bg="bg-chart-2/10"
        />
        <StatCard
          title="Completed"
          value={completed}
          icon={CheckCircle2}
          color="text-green-500"
          bg="bg-green-500/10"
        />
        <StatCard
          title="Overdue"
          value={overdue}
          icon={AlertTriangle}
          color="text-destructive"
          bg="bg-destructive/10"
        />
      </div>

      <SystemHealthCard />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Task Status</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={STATUS_COLORS[i]} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--popover-foreground))",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No tasks yet
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Task Priority</CardTitle>
          </CardHeader>
          <CardContent>
            {priorityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={priorityData}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--popover-foreground))",
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {priorityData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No tasks yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-destructive" />
              <CardTitle className="text-base">High Priority / At Risk</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {atRiskTasks.length > 0 ? (
              <div className="space-y-3">
                {atRiskTasks.slice(0, 8).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.project.name}
                        {task.assignee ? ` · ${task.assignee.name}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {task.dueDate &&
                        new Date(task.dueDate) < new Date() &&
                        task.status !== "DONE" && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger render={<Badge variant="destructive" className="text-[10px] cursor-help" />}>
                                Overdue
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Past due date: {new Date(task.dueDate).toLocaleDateString()}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger render={<Badge
                              variant="outline"
                              className="text-[10px] cursor-help"
                              style={{
                                borderColor: PRIORITY_COLORS[task.priority],
                                color: PRIORITY_COLORS[task.priority],
                              }}
                            />}>
                            {task.priority}
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>High severity task priority</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No at-risk tasks. Great job! 🎉
              </p>
            )}
          </CardContent>
        </Card>
        <SystemActivityLog />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TeamCapacityHeatmap />
        </div>
        <div>
          <StaffAIAdvisor />
        </div>
      </div>
    </div>
  );
}

function StaffAIAdvisor() {
  const [advice, setAdvice] = useState<string>("Initializing SRE analysis...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdvice = async () => {
      try {
        const heatmapRes = await fetch("/api/workload");
        const heatmapData = await heatmapRes.json();
        const tasksRes = await fetch("/api/tasks");
        const tasksData = await tasksRes.json();
        const urgentTasks = tasksData.tasks?.filter((t: any) => t.priority === "URGENT" && t.status !== "DONE");

        const { getAgenticAdvice } = await import("@/lib/actions/ai-advisor");
        const result = await getAgenticAdvice(heatmapData.workload || [], urgentTasks || []);
        setAdvice(result.advice);
      } catch (e) {
        setAdvice("Failed to connect to Staff AI Advisor.");
      } finally {
        setLoading(false);
      }
    };
    fetchAdvice();
  }, []);

  return (
    <Card className="h-full bg-indigo-950/20 border-indigo-500/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
          <CardTitle className="text-base text-indigo-400">Staff AI Advisor</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-4 bg-indigo-500/10 rounded w-full"></div>
            <div className="h-4 bg-indigo-500/10 rounded w-5/6"></div>
          </div>
        ) : (
          <p className="text-sm text-indigo-200 leading-relaxed">
            {advice}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  bg,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold tracking-tight">{value}</p>
          </div>
          <div className={`h-12 w-12 rounded-xl ${bg} flex items-center justify-center`}>
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SystemActivityLog() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getRecentAuditLogs().then((res) => {
      if (res.logs) setLogs(res.logs);
      setLoading(false);
    });
  }, []);

  useSyncBus(["task-moved", "task-created", "task-deleted"], () => {
    // Just refetch the recent logs
    getRecentAuditLogs().then((res) => {
      if (res.logs) setLogs(res.logs);
    });
  });

  const rowVirtualizer = useVirtualizer({
    count: logs.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 5,
  });

  return (
    <Card className="bg-zinc-950 text-zinc-50 border-zinc-800 font-mono text-xs overflow-hidden flex flex-col h-[350px]">
      <CardHeader className="border-b border-zinc-800 bg-zinc-900/50 pb-3 pt-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-zinc-400" />
            <CardTitle className="text-sm font-medium tracking-wide">SYSTEM_ACTIVITY_LOG</CardTitle>
          </div>
          <div className="flex gap-1.5">
            <div className="h-2 w-2 rounded-full bg-red-500/80"></div>
            <div className="h-2 w-2 rounded-full bg-yellow-500/80"></div>
            <div className="h-2 w-2 rounded-full bg-green-500/80"></div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 bg-zinc-950 flex-1 overflow-hidden">
        {loading ? (
          <div className="p-4 animate-pulse space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-4 bg-zinc-800/50 rounded w-full"></div>
            ))}
          </div>
        ) : logs.length > 0 ? (
          <div ref={parentRef} className="h-full overflow-auto p-4 custom-scrollbar">
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const log = logs[virtualRow.index];
                return (
                  <div
                    key={virtualRow.key}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="flex items-start gap-2 break-all leading-relaxed"
                  >
                    <span className="text-zinc-500 shrink-0 select-none">
                      [{new Date(log.createdAt).toISOString().split("T")[1].split(".")[0]}]
                    </span>
                    <span className="text-blue-400 shrink-0">[{log.user.email.split("@")[0]}]</span>
                    <span className="text-emerald-400 shrink-0 font-semibold">[{log.action}]</span>
                    <span className="text-zinc-300 truncate">{log.entity}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <p className="text-zinc-500">No recent activity detected.</p>
            <div className="flex items-center gap-2 text-zinc-500 pt-2 animate-pulse">
              <span>&gt;</span>
              <span className="w-2 h-3 bg-zinc-500 block"></span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SystemHealthCard() {
  const [health, setHealth] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const fetchHealth = () => {
      fetch("/api/health")
        .then((r) => r.json())
        .then((data) => {
          setHealth(data);
          setHistory((prev) => {
            const newHistory = [...prev, { time: new Date().toLocaleTimeString(), latency: data.database.latency_ms }];
            return newHistory.slice(-20); // Keep last 20 ticks
          });
        });
    };
    fetchHealth();
    const interval = setInterval(fetchHealth, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!health) return null;

  return (
    <Card className="bg-zinc-950 text-zinc-50 border-zinc-800">
      <CardHeader className="border-b border-zinc-800 bg-zinc-900/50 pb-3 pt-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium tracking-wide">SYSTEM_TELEMETRY</CardTitle>
          <Badge variant="outline" className="border-zinc-700 bg-zinc-900 text-xs">
            {health.uptime} Uptime
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-zinc-950">
        <div className="space-y-1">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">DB Latency</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-mono text-zinc-100">{health.database.latency_ms}ms</span>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Pool Status</p>
          <p className="text-sm font-mono text-emerald-400">{health.database.pool_status}</p>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Memory (RSS)</p>
          <p className="text-sm font-mono text-blue-400">{health.memory_usage.rss}</p>
        </div>
        <div className="col-span-1 sm:col-span-3 h-20 mt-2">
          {history.length > 0 && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <RechartsTooltip
                  contentStyle={{
                    background: "#09090b",
                    border: "1px solid #27272a",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                  itemStyle={{ color: "#10b981" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}


