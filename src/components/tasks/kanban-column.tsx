"use client";

import { Draggable, type DroppableProvided } from "@hello-pangea/dnd";
import { motion, AnimatePresence } from "framer-motion";
import { TaskCard } from "@/components/tasks/task-card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TaskItem, UserOption } from "@/app/dashboard/tasks/page";

interface KanbanColumnProps {
  column: { id: string; label: string; color: string };
  tasks: TaskItem[];
  isAdmin: boolean;
  users: UserOption[];
  provided: DroppableProvided;
  isDraggingOver: boolean;
  selectedTaskIds?: Set<string>;
  onToggleSelection?: (taskId: string, isShiftSelect: boolean) => void;
  onTaskUpdate: (taskId: string, data: Partial<TaskItem>) => void;
  onTaskDelete: (taskId: string) => void;
}

export function KanbanColumn({
  column,
  tasks,
  isAdmin,
  users,
  provided,
  isDraggingOver,
  selectedTaskIds = new Set(),
  onToggleSelection = () => {},
  onTaskUpdate,
  onTaskDelete,
}: KanbanColumnProps) {
  return (
    <div
      ref={provided.innerRef}
      {...provided.droppableProps}
      className={cn(
        "rounded-xl border p-4 min-h-[400px] transition-colors duration-200",
        isDraggingOver
          ? "bg-primary/5 border-primary/30"
          : "bg-muted/30 border-border"
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`h-3 w-3 rounded-full ${column.color}`} />
          <h3 className="font-semibold text-sm">{column.label}</h3>
        </div>
        <Badge variant="secondary" className="text-xs">
          {tasks.length}
        </Badge>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {tasks.map((task, index) => (
            <Draggable key={task.id} draggableId={task.id} index={index}>
              {(dragProvided, dragSnapshot) => (
                <div
                  ref={dragProvided.innerRef}
                  {...dragProvided.draggableProps}
                  {...dragProvided.dragHandleProps}
                >
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <TaskCard
                      task={task}
                      isAdmin={isAdmin}
                      users={users}
                      isDragging={dragSnapshot.isDragging}
                      isSelected={selectedTaskIds.has(task.id)}
                      onToggleSelection={(shiftKey) => onToggleSelection(task.id, shiftKey)}
                      onUpdate={onTaskUpdate}
                      onDelete={onTaskDelete}
                    />
                  </motion.div>
                </div>
              )}
            </Draggable>
          ))}
        </AnimatePresence>
        {provided.placeholder}
      </div>

      {tasks.length === 0 && (
        <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
          Drop tasks here
        </div>
      )}
    </div>
  );
}
