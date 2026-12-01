import { Child, completionKey } from "../../data/content";
import { Attendance } from "../../types/followUp";
import { Enrollment, LessonPlan, publishedForChild } from "../../types/lessons";

type TrackingSource = {
  children: Child[];
  enrollments: Enrollment[];
  lessonPlans: LessonPlan[];
  done: string[];
  attendance: Attendance[];
  demo: boolean;
};
export function classProgressForChild(
  source: TrackingSource,
  childId: string,
  classId: string,
) {
  if (
    !source.children.some((c) => c.id === childId) ||
    !source.enrollments.some(
      (e) => e.child_id === childId && e.class_id === classId,
    )
  )
    return null;
  const lessons = publishedForChild(
    source.lessonPlans,
    childId,
    source.enrollments,
    source.demo,
  ).filter((l) => l.class_id === classId);
  return {
    lessons,
    completed: lessons.filter((l) =>
      source.done.includes(completionKey(childId, l.id)),
    ).length,
    attendance: source.attendance.filter(
      (r) => r.child_id === childId && r.class_id === classId,
    ),
  };
}
export function participationSummary(records: Attendance[]) {
  const present = records.filter((r) => r.status === "present").length;
  const absent = records.length - present;
  return `${present} ${present === 1 ? "participação" : "participações"} · ${absent} ${absent === 1 ? "ausência registrada" : "ausências registradas"}`;
}
