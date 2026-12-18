import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Calendar } from 'lucide-react';
import PriorityBadge from './PriorityBadge.jsx';
import { TASK_STATUSES } from '../utils/constants.js';
import { formatDate, isOverdue } from '../utils/formatDate.js';

const COLUMN_HEADER_STYLES = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-800',
  'In Progress': 'border-blue-200 bg-blue-50 text-blue-800',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
};

function KanbanCard({ task }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task._id,
    data: { task },
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  const overdue = isOverdue(task.deadline, task.status);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`cursor-grab active:cursor-grabbing rounded-md border border-gray-200 bg-white p-3.5 hover:border-gray-300 ${
        isDragging ? 'opacity-70 ring-1 ring-blue-500 shadow-md z-20' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-900">{task.title}</p>
        <GripVertical className="h-4 w-4 shrink-0 text-gray-400" />
      </div>
      <p className="mt-1 text-xs text-blue-600">{task.project?.name || 'Project'}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-gray-500">
        <span className="truncate">{task.assignedTo?.name || 'Unassigned'}</span>
        <PriorityBadge priority={task.priority} />
      </div>
      {task.deadline && (
        <div
          className={`mt-2 flex items-center gap-1 text-xs ${
            overdue ? 'font-medium text-red-600' : 'text-gray-400'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatDate(task.deadline)}</span>
        </div>
      )}
    </div>
  );
}

function KanbanColumn({ status, tasks }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-lg border bg-gray-100/70 p-3 min-h-[380px] ${
        isOver ? 'border-blue-400 bg-blue-50/40' : 'border-gray-200'
      }`}
    >
      <div
        className={`mb-3 flex items-center justify-between rounded-md border px-3 py-2 text-xs font-semibold ${
          COLUMN_HEADER_STYLES[status] || 'border-gray-200 bg-white text-gray-800'
        }`}
      >
        <span>{status}</span>
        <span>{tasks.length}</span>
      </div>
      <div className="space-y-2.5 flex-1">
        {tasks.length === 0 ? (
          <p className="py-8 text-center text-xs text-gray-400">Drop tasks here</p>
        ) : (
          tasks.map((task) => <KanbanCard key={task._id} task={task} />)
        )}
      </div>
    </div>
  );
}

export default function KanbanBoard({ tasks, onMoveTask }) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;
    const task = active.data.current?.task;
    const nextStatus = over.id;
    if (!task || !TASK_STATUSES.includes(nextStatus) || task.status === nextStatus) return;
    onMoveTask(task, nextStatus);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
          />
        ))}
      </div>
    </DndContext>
  );
}
