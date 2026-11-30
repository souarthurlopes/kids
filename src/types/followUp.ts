export type Observation = {
  id: string;
  child_id: string;
  body: string;
  created_at: string;
};
export type Attendance = {
  id: string;
  child_id: string;
  class_id: string;
  meeting_date: string;
  status: "present" | "absent";
};
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validMeetingDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00");
  return (
    !Number.isNaN(date.getTime()) &&
    localDate(date) === value &&
    value <= localDate()
  );
}
export function mergeAttendance(current: Attendance[], record: Attendance) {
  return [
    ...current.filter(
      (item) =>
        !(
          item.child_id === record.child_id &&
          item.class_id === record.class_id &&
          item.meeting_date === record.meeting_date
        ),
    ),
    record,
  ];
}
