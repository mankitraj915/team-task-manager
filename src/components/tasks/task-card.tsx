"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { Trash2, Pencil, Calendar, User, Loader2 } from "lucide-react";
import type { TaskItem, UserOption } from "@/app/dashboard/tasks/page";

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  LOW: { label: "Low", className: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20" },
  MEDIUM: { label: "Medium", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  HIGH: { label: "High", className: "bg-orange-500/10 text-orange-500 border-orange-500/20" },
  URGENT: { label: "Urgent", className: "bg-red-500/10 text-red-500 border-red-500/20" },
};

interface TaskCardProps {
  task: TaskItem;
  isAdmin: boolean;
  users: UserOption[];
  isDragging: boolean;
  isSelected?: boolean;
  onToggleSelection?: (isShiftSelect: boolean) => void;
  onUpdate: (taskId: string, data: Partial<TaskItem>) => void;
  onDelete: (taskId: string) => void;
}

export function TaskCard({
  task,
  isAdmin,
  users,
  isDragging,
  isSelected = false,
  onToggleSelection = () => {},
  onUpdate,
  onDelete,
}: TaskCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const priorityInfo = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM;

  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    task.status !== "DONE";

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);

    const data: Record<string, unknown> = {};
    const title = formData.get("title") as string;
    if (title && title !== task.title) data.title = title;

    if (isAdmin) {
      const assignedTo = formData.get("assignedTo") as string;
      if (assignedTo === "unassigned") {
        data.assignedTo = null;
      } else if (assignedTo && assignedTo !== task.assignedTo) {
        data.assignedTo = assignedTo;
      }

      const priority = formData.get("priority") as string;
      if (priority && priority !== task.priority) data.priority = priority;
    }

    if (Object.keys(data).length > 0) {
      onUpdate(task.id, data as Partial<TaskItem>);
    }

    setSubmitting(false);
    setEditOpen(false);
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return; // Ignore if typing in input
    if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      setEditOpen(true);
      // In a more complex app, this could open just the assignee dropdown
    } else if (e.key === "s" || e.key === "S") {
      e.preventDefault();
      const nextStatus = task.status === "TODO" ? "IN_PROGRESS" : task.status === "IN_PROGRESS" ? "DONE" : "TODO";
      onUpdate(task.id, { status: nextStatus });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      if (isAdmin) onDelete(task.id);
    }
  };

  return (
    <>
      <ContextMenu>
        {/* @ts-ignore */}
        <ContextMenuTrigger asChild>
          <Card
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onClick={(e) => onToggleSelection(e.shiftKey)}
            className={cn(
              "transition-all duration-200 cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-primary/50",
              isDragging && "shadow-xl rotate-2 scale-105 opacity-90",
              isOverdue && "border-destructive/40",
              isSelected && "ring-2 ring-primary border-primary bg-primary/5"
            )}
          >
            <CardContent className="p-4 space-y-3 pointer-events-none">
              <div className="flex items-start justify-between gap-2 pointer-events-auto">
                <p className="text-sm font-medium leading-snug">{task.title}</p>
                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditOpen(true);
                    }}
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(task.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-1.5">
                <Badge
                  variant="outline"
                  className={cn("text-[10px] px-1.5 py-0", priorityInfo.className)}
                >
                  {priorityInfo.label}
                </Badge>
                {isOverdue && (
                  <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                    Overdue
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="truncate max-w-[120px]">{task.project.name}</span>
                <div className="flex items-center gap-3">
                  {task.dueDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(task.dueDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  )}
                  {task.assignee && (
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {task.assignee.name?.split(" ")[0]}
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-64">
          <ContextMenuItem onClick={() => setEditOpen(true)}>
            Edit Task
            <span className="ml-auto text-xs text-muted-foreground">A</span>
          </ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              Change Status
              <span className="ml-auto text-xs text-muted-foreground">S</span>
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-48">
              <ContextMenuItem onClick={() => onUpdate(task.id, { status: "TODO" })}>To Do</ContextMenuItem>
              <ContextMenuItem onClick={() => onUpdate(task.id, { status: "IN_PROGRESS" })}>In Progress</ContextMenuItem>
              <ContextMenuItem onClick={() => onUpdate(task.id, { status: "DONE" })}>Done</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          {isAdmin && (
            <ContextMenuSub>
              <ContextMenuSubTrigger>Change Priority</ContextMenuSubTrigger>
              <ContextMenuSubContent className="w-48">
                <ContextMenuItem onClick={() => onUpdate(task.id, { priority: "LOW" })}>Low</ContextMenuItem>
                <ContextMenuItem onClick={() => onUpdate(task.id, { priority: "MEDIUM" })}>Medium</ContextMenuItem>
                <ContextMenuItem onClick={() => onUpdate(task.id, { priority: "HIGH" })}>High</ContextMenuItem>
                <ContextMenuItem onClick={() => onUpdate(task.id, { priority: "URGENT" })}>Urgent</ContextMenuItem>
              </ContextMenuSubContent>
            </ContextMenuSub>
          )}
          {isAdmin && (
            <>
              <ContextMenuSeparator />
              <ContextMenuItem 
                onClick={() => onDelete(task.id)}
                className="text-destructive focus:text-destructive"
              >
                Delete
                <span className="ml-auto text-xs text-muted-foreground">Del</span>
              </ContextMenuItem>
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-task-title">Title</Label>
              <Input
                id="edit-task-title"
                name="title"
                defaultValue={task.title}
                required
                disabled={submitting}
              />
            </div>

            {isAdmin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="edit-task-priority">Priority</Label>
                  <Select name="priority" defaultValue={task.priority}>
                    <SelectTrigger id="edit-task-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-task-assignee">Assigned To</Label>
                  <Select
                    name="assignedTo"
                    defaultValue={task.assignedTo || "unassigned"}
                  >
                    <SelectTrigger id="edit-task-assignee">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
