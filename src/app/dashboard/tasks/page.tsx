"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import dynamic from 'next/dynamic';

const ProjectTimeline = dynamic(
  () => import("@/components/projects/ProjectTimeline").then(mod => mod.ProjectTimeline),
  { ssr: false }
);
import { CreateTaskDialog } from "@/components/tasks/create-task-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus, LayoutGrid, CalendarDays } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useSyncBus } from "@/hooks/useSyncBus";
import { SafeHydrate } from "@/components/providers/safe-hydrate";

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  createdAt: string;
  assignedTo: string | null;
  projectId: string;
  assignee: { id: string; name: string; email: string } | null;
  project: { id: string; name: string };
}

export interface ProjectOption {
  id: string;
  name: string;
}

export interface UserOption {
  id: string;
  name: string;
  email: string;
}

export default function TasksPage() {
  const { data: session } = useSession();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [view, setView] = useState<"board" | "timeline">("board");

  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());

  const isAdmin = session?.user?.role === "ADMIN";

  const fetchData = useCallback(async () => {
    try {
      const [tasksRes, projectsRes, usersRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/projects"),
        isAdmin ? fetch("/api/users") : Promise.resolve(null),
      ]);

      const tasksData = await tasksRes.json();
      const projectsData = await projectsRes.json();
      const usersData = usersRes ? await usersRes.json() : { users: [] };

      setTasks(tasksData.tasks || []);
      setProjects(
        (projectsData.projects || []).map((p: ProjectOption) => ({
          id: p.id,
          name: p.name,
        }))
      );
      setUsers(usersData.users || []);
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
    fetchData();
  }, [fetchData]);

  const [shadowTasks, setShadowTasks] = useState<TaskItem[] | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    
    import("@/lib/yjs-store").then(({ ytasks }) => {
      import("@/lib/proto-client").then(({ TaskListMessage }) => {
        const updateTasks = () => {
          const worker = new Worker(new URL("@/workers/orchestrator.worker.ts", import.meta.url));
          
          const rawTasks = ytasks.toArray();
          const buffer = TaskListMessage.encode({ tasks: rawTasks }).finish();
          
          worker.postMessage({ type: "SORT_AND_FILTER", payload: buffer.buffer }, [buffer.buffer]);
          worker.onmessage = (e) => {
            const decoded: any = TaskListMessage.decode(new Uint8Array(e.data.payload));
            setTasks(decoded.tasks);
          };
        };

        ytasks.observe(updateTasks);
        updateTasks();
        
        return () => ytasks.unobserve(updateTasks);
      });
    });
  }, [isHydrated]);

  const activeTasks = shadowTasks && shadowTasks.length > 0 ? shadowTasks : tasks;

  useSyncBus(["task-moved", "task-created", "task-deleted"], (event) => {
    if (event.type === "task-moved") {
      setTasks((prev) => {
        const idx = prev.findIndex((t) => t.id === event.data.task.id);
        if (idx === -1) return [event.data.task, ...prev];
        const next = [...prev];
        next[idx] = { ...next[idx], ...event.data.task };
        return next;
      });
    } else if (event.type === "task-created") {
      setTasks((prev) => {
        if (prev.find(t => t.id === event.data.task.id)) return prev;
        return [event.data.task, ...prev];
      });
    } else if (event.type === "task-deleted") {
      setTasks((prev) => prev.filter((t) => t.id !== event.data.taskId));
    }
  });

  const toggleTaskSelection = useCallback(
    (taskId: string, isShiftSelect: boolean) => {
      setSelectedTaskIds((prev) => {
        const next = new Set(prev);
        if (next.has(taskId)) {
          next.delete(taskId);
        } else {
          if (!isShiftSelect) {
            next.clear();
          }
          next.add(taskId);
        }
        return next;
      });
    },
    []
  );

  async function handleBulkStatusUpdate(newStatus: string) {
    const ids = Array.from(selectedTaskIds);
    if (!ids.length) return;

    const prev = tasks;
    setTasks((t) =>
      t.map((task) => (ids.includes(task.id) ? { ...task, status: newStatus } : task))
    );
    setSelectedTaskIds(new Set());

    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus }),
          })
        )
      );
      toast.success(`${ids.length} tasks updated`, {
        action: { label: "Undo", onClick: () => setTasks(prev) },
      });
    } catch {
      setTasks(prev);
      toast.error("Failed to update tasks");
    }
  }

  async function handleBulkAssigneeUpdate(userId: string) {
    const ids = Array.from(selectedTaskIds);
    if (!ids.length || !isAdmin) return;

    const prev = tasks;
    const user = users.find(u => u.id === userId);
    setTasks((t) =>
      t.map((task) => (ids.includes(task.id) ? { ...task, assignedTo: userId, assignee: user ? { id: user.id, name: user.name, email: user.email } : null } : task))
    );
    setSelectedTaskIds(new Set());

    try {
      await Promise.all(
        ids.map((id) =>
          fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assignedTo: userId }),
          })
        )
      );
      toast.success(`${ids.length} tasks assigned`, {
        action: { label: "Undo", onClick: () => setTasks(prev) },
      });
    } catch {
      setTasks(prev);
      toast.error("Failed to assign tasks");
    }
  }

  async function handleStatusChange(taskId: string, newStatus: string) {
    const prev = tasks;
    const oldTask = tasks.find(t => t.id === taskId);
    setTasks((t) =>
      t.map((task) =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        setTasks(prev);
        if (res.status === 404) {
          toast.error("Task no longer exists.");
          setTasks((t) => t.filter((task) => task.id !== taskId));
        } else {
          toast.error("Failed to update task status");
        }
        return;
      }

      toast.success("Task status updated", {
        action: { label: "Undo", onClick: () => oldTask && handleStatusChange(taskId, oldTask.status) }
      });
    } catch {
      setTasks(prev);
      toast.error("Failed to update task status");
    }
  }

  async function handleTaskUpdate(
    taskId: string,
    data: Partial<TaskItem>
  ) {
    const prev = tasks;
    setTasks((t) =>
      t.map((task) => (task.id === taskId ? { ...task, ...data } : task))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        setTasks(prev);
        toast.error("Failed to update task");
        return;
      }

      const { task } = await res.json();
      setTasks((t) => t.map((tt) => (tt.id === task.id ? task : tt)));
      toast.success("Task updated", {
        action: { label: "Undo", onClick: () => setTasks(prev) }
      });
    } catch {
      setTasks(prev);
      toast.error("Failed to update task");
    }
  }

  async function handleTaskDelete(taskId: string) {
    const prev = tasks;
    setTasks((t) => t.filter((task) => task.id !== taskId));
    
    // In a real app we'd keep the ID to restore it via API
    toast.success("Task deleted", {
      action: { label: "Undo", onClick: () => setTasks(prev) }
    });

    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) {
        setTasks(prev);
        toast.error("Failed to delete task");
      }
    } catch {
      setTasks(prev);
      toast.error("Failed to delete task");
    }
  }

  async function handleTaskCreate(data: {
    title: string;
    description?: string;
    priority?: string;
    projectId: string;
    assignedTo?: string;
    dueDate?: string;
  }) {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Failed to create task");
        return;
      }

      const { task } = await res.json();
      setTasks((t) => [task, ...t]);
      toast.success("Task created");
      setCreateOpen(false);
    } catch {
      toast.error("Something went wrong");
    }
  }



  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-8 w-28" />
              {Array.from({ length: 3 }).map((_, j) => (
                <Skeleton key={j} className="h-32" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <SafeHydrate>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
            <p className="text-muted-foreground mt-1">
              Drag and drop tasks between columns to update their status.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-muted p-1 rounded-lg">
              <Button
                variant={view === "board" ? "secondary" : "ghost"}
                size="sm"
                className="px-3"
                onClick={() => setView("board")}
              >
                <LayoutGrid className="h-4 w-4 mr-2" />
                Board
              </Button>
              <Button
                variant={view === "timeline" ? "secondary" : "ghost"}
                size="sm"
                className="px-3"
                onClick={() => setView("timeline")}
              >
                <CalendarDays className="h-4 w-4 mr-2" />
                Timeline
              </Button>
            </div>
            {isAdmin && (
              <CreateTaskDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                projects={projects}
                users={users}
                onSubmit={handleTaskCreate}
                trigger={
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    New Task
                  </>
                }
              />
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === "board" ? (
            <motion.div
              key="board"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <KanbanBoard
                tasks={activeTasks}
                isAdmin={isAdmin}
                users={users}
                selectedTaskIds={selectedTaskIds}
                onToggleSelection={toggleTaskSelection}
                onStatusChange={handleStatusChange}
                onTaskUpdate={handleTaskUpdate}
                onTaskDelete={handleTaskDelete}
              />
            </motion.div>
          ) : (
            <motion.div
              key="timeline"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <ProjectTimeline tasks={activeTasks} />
            </motion.div>
          )}
        </AnimatePresence>

        {selectedTaskIds.size > 0 && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-5">
            <div className="bg-popover text-popover-foreground shadow-2xl border rounded-full px-6 py-3 flex items-center gap-4">
              <span className="text-sm font-medium border-r pr-4">
                {selectedTaskIds.size} selected
              </span>
              <div className="flex items-center gap-2">
                <select
                  className="bg-transparent text-sm cursor-pointer outline-none font-medium text-blue-500"
                  onChange={(e) => handleBulkStatusUpdate(e.target.value)}
                  value=""
                >
                  <option value="" disabled>Set Status...</option>
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
                {isAdmin && (
                  <select
                    className="bg-transparent text-sm cursor-pointer outline-none font-medium text-emerald-500 pl-2 border-l"
                    onChange={(e) => handleBulkAssigneeUpdate(e.target.value)}
                    value=""
                  >
                    <option value="" disabled>Assign To...</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                )}
                <button
                  className="text-xs text-muted-foreground hover:text-foreground ml-4"
                  onClick={() => setSelectedTaskIds(new Set())}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
        
        <div className="fixed bottom-0 left-0 right-0 z-[100] flex justify-center">
          {/* We lazy load TemporalScrubber on client only */}
          {isHydrated && require("@/components/dashboard/TemporalScrubber").TemporalScrubber({
            onSnapshotRender: setShadowTasks
          })}
        </div>
      </div>
    </SafeHydrate>
  );
}
