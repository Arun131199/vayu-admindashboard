
import { useEffect, useState } from "react";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from "@dnd-kit/core";

import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
    arrayMove,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Save, RotateCcw } from "lucide-react";

export interface ReorderCourse {
    id: number;
    courseName: string;
    courseStatus?: string;
}

interface Props {
    courses: ReorderCourse[];
    onSaveOrder: (courseIds: number[]) => Promise<void>;
    /** Defaults are for courses; category pages pass their own wording. */
    title?: string;
    description?: string;
    emptyText?: string;
}

interface SortableCourseProps {
    course: ReorderCourse;
    index: number;
}

function SortableCourse({ course, index }: SortableCourseProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: course.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex items-center gap-4 rounded-xl border p-4
                bg-white dark:bg-gray-900
                ${isDragging
                    ? "border-yellow-500 shadow-lg opacity-80"
                    : "border-gray-200 dark:border-gray-700"
                }`}
        >
            <button
                type="button"
                {...attributes}
                {...listeners}
                className="cursor-grab touch-none text-gray-400 hover:text-yellow-500 active:cursor-grabbing"
                aria-label={`Drag ${course.courseName}`}
            >
                <GripVertical size={22} />
            </button>

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-yellow-100 text-sm font-bold text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400">
                {index + 1}
            </span>

            <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900 dark:text-white">
                    {course.courseName}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                    {course.courseStatus || "COURSE"}
                </p>
            </div>
        </div>
    );
}

export default function CourseReorderBoard({
    courses,
    onSaveOrder,
    title = "Reorder Courses",
    description = "Drag courses to arrange their display order in the mobile app.",
    emptyText = "No live courses available.",
}: Props) {
    const [orderedCourses, setOrderedCourses] = useState(courses);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setOrderedCourses(courses);
    }, [courses]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 5 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const hasChanges =
        orderedCourses.map((course) => course.id).join(",") !==
        courses.map((course) => course.id).join(",");

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (!over || active.id === over.id) return;

        setOrderedCourses((current) => {
            const oldIndex = current.findIndex(
                (course) => course.id === active.id
            );
            const newIndex = current.findIndex(
                (course) => course.id === over.id
            );

            if (oldIndex === -1 || newIndex === -1) return current;

            return arrayMove(current, oldIndex, newIndex);
        });
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            await onSaveOrder(orderedCourses.map((course) => course.id));
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        setOrderedCourses(courses);
    };

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold dark:text-white">
                        {title}
                    </h2>
                    <p className="text-sm text-gray-500">
                        {description}
                    </p>
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={!hasChanges || saving}
                        className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={!hasChanges || saving}
                        className="inline-flex items-center gap-2 rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
                    >
                        <Save size={16} />
                        {saving ? "Saving..." : "Save Order"}
                    </button>
                </div>
            </div>

            {orderedCourses.length === 0 ? (
                <div className="rounded-xl border border-dashed p-10 text-center text-gray-500">
                    {emptyText}
                </div>
            ) : (
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={orderedCourses.map((course) => course.id)}
                        strategy={verticalListSortingStrategy}
                    >
                        <div className="space-y-3">
                            {orderedCourses.map((course, index) => (
                                <SortableCourse
                                    key={course.id}
                                    course={course}
                                    index={index}
                                />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            )}
        </section>
    );
}
