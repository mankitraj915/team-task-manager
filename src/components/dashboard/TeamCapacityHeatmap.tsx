"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users } from "lucide-react";

interface WorkloadEntry {
  id: string;
  name: string;
  email: string;
  role: string;
  inProgressCount: number;
}

export function TeamCapacityHeatmap() {
  const [workload, setWorkload] = useState<WorkloadEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/workload")
      .then((r) => r.json())
      .then((d) => setWorkload(d.workload || []))
      .catch(() => setWorkload([]))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...workload]
    .filter((w) => w.role === "MEMBER")
    .sort((a, b) => b.inProgressCount - a.inProgressCount);

  function getLoadColor(count: number) {
    if (count > 5) return "bg-red-500";
    if (count >= 3) return "bg-yellow-500";
    return "bg-emerald-500";
  }

  function getLoadLabel(count: number) {
    if (count > 5) return "Overloaded";
    if (count >= 3) return "At Capacity";
    return "Available";
  }

  function getLoadBadgeVariant(count: number): "destructive" | "secondary" | "default" {
    if (count > 5) return "destructive";
    if (count >= 3) return "secondary";
    return "default";
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-500" />
          <CardTitle className="text-base">Team Capacity Heatmap</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : sorted.length > 0 ? (
          <div className="space-y-3">
            {sorted.map((member) => {
              const maxTasks = 8;
              const pct = Math.min((member.inProgressCount / maxTasks) * 100, 100);
              return (
                <div key={member.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`h-2 w-2 rounded-full shrink-0 ${getLoadColor(member.inProgressCount)}`} />
                      <span className="font-medium truncate">{member.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{member.inProgressCount} tasks</span>
                      <Badge variant={getLoadBadgeVariant(member.inProgressCount)} className="text-[10px]">
                        {getLoadLabel(member.inProgressCount)}
                      </Badge>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getLoadColor(member.inProgressCount)}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">No team members found.</p>
        )}
      </CardContent>
    </Card>
  );
}
