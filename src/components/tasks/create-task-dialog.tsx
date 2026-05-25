"use client";

import { useState } from "react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import type { ProjectOption, UserOption } from "@/app/dashboard/tasks/page";

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectOption[];
  users: UserOption[];
  onSubmit: (data: {
    title: string;
    description?: string;
    priority?: string;
    projectId: string;
    assignedTo?: string;
    dueDate?: string;
  }) => Promise<void>;
  trigger: React.ReactNode;
}

export function CreateTaskDialog({
  open,
  onOpenChange,
  projects,
  users,
  onSubmit,
  trigger,
}: CreateTaskDialogProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const data: {
      title: string;
      description?: string;
      priority?: string;
      projectId: string;
      assignedTo?: string;
      dueDate?: string;
    } = {
      title: formData.get("title") as string,
      projectId: formData.get("projectId") as string,
    };

    const description = formData.get("description") as string;
    if (description) data.description = description;

    const priority = formData.get("priority") as string;
    if (priority) data.priority = priority;

    const assignedTo = formData.get("assignedTo") as string;
    if (assignedTo && assignedTo !== "none") data.assignedTo = assignedTo;

    const dueDate = formData.get("dueDate") as string;
    if (dueDate) data.dueDate = new Date(dueDate).toISOString();

    await onSubmit(data);
    setSubmitting(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button />}>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-task-title">Title</Label>
            <Input
              id="new-task-title"
              name="title"
              required
              placeholder="Task title"
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-task-desc">Description</Label>
            <Input
              id="new-task-desc"
              name="description"
              placeholder="Optional description"
              disabled={submitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="new-task-project">Project</Label>
              <Select name="projectId" required>
                <SelectTrigger id="new-task-project">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-task-priority">Priority</Label>
              <Select name="priority" defaultValue="MEDIUM">
                <SelectTrigger id="new-task-priority">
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="new-task-assignee">Assign To</Label>
              <Select name="assignedTo" defaultValue="none">
                <SelectTrigger id="new-task-assignee">
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-task-due">Due Date</Label>
              <Input
                id="new-task-due"
                name="dueDate"
                type="date"
                disabled={submitting}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Task
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
