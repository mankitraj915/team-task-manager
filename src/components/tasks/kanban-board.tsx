"use client";

import {
  DragDropContext,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import { KanbanColumn } from "@/components/tasks/kanban-column";
import type { TaskItem, UserOption } from "@/app/dashboard/tasks/page";

const COLUMNS = [
  { id: "TODO", label: "To Do", color: "bg-orange-500" },
  { id: "IN_PROGRESS", label: "In Progress", color: "bg-blue-500" },
  { id: "DONE", label: "Done", color: "bg-green-500" },
];

interface KanbanBoardProps {
  tasks: TaskItem[];
  isAdmin: boolean;
  users: UserOption[];
  selectedTaskIds?: Set<string>;
  onToggleSelection?: (taskId: string, isShiftSelect: boolean) => void;
  onStatusChange: (taskId: string, newStatus: string) => void;
  onTaskUpdate: (taskId: string, data: Partial<TaskItem>) => void;
  onTaskDelete: (taskId: string) => void;
}

export function KanbanBoard({
  tasks,
  isAdmin,
  users,
  selectedTaskIds = new Set(),
  onToggleSelection = () => {},
  onStatusChange,
  onTaskUpdate,
  onTaskDelete,
}: KanbanBoardProps) {
  function handleDragEnd(result: DropResult) {
    if (!result.destination) return;

    const { draggableId, destination } = result;
    const newStatus = destination.droppableId;

    const task = tasks.find((t) => t.id === draggableId);
    if (!task || task.status === newStatus) return;

    onStatusChange(draggableId, newStatus);
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {COLUMNS.map((column) => (
          <Droppable key={column.id} droppableId={column.id}>
            {(provided, snapshot) => (
              <KanbanColumn
                column={column}
                tasks={tasks.filter((t) => t.status === column.id)}
                isAdmin={isAdmin}
                users={users}
                provided={provided}
                isDraggingOver={snapshot.isDraggingOver}
                selectedTaskIds={selectedTaskIds}
                onToggleSelection={onToggleSelection}
                onTaskUpdate={onTaskUpdate}
                onTaskDelete={onTaskDelete}
              />
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}
