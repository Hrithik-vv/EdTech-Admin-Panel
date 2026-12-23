export const roles = [
  "Super Admin",
  "Admin",
  "Instructor",
  "Support Agent",
  "Student",
];
export const states = [
  "Open",
  "In progress",
  "Waiting for student",
  "Resolved",
  "Closed",
];
export const scopes = ["General", "Course", "Module"];
export const types = ["Text", "Video", "PDF"];
export const levels = ["Beginner", "Intermediate", "Advanced"];
export const percent = (e) => e.done.length * 20;
export const complete = (m) => Boolean(m.title.trim() && m.body.trim());
export const norm = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase();
export function groupReport(
  data,
  kind,
  from = "",
  to = "",
  category = "",
  course = "",
  status = "",
) {
  const rows = {},
    valid = (x) => {
      const day = x.date?.slice(0, 10);
      const c = data.courses.find((c) => c.id === x.course);
      return (
        day &&
        (!from || day >= from) &&
        (!to || day <= to) &&
        (!category || c?.live?.category === category) &&
        (!course || x.course === course)
      );
    };
  const tickets = kind === "Tickets",
    ratings = kind === "Ratings";
  const source = tickets
    ? data.tickets.filter((t) => !status || t.status === status)
    : ratings
      ? data.reviews.filter((r) => !r.hidden)
      : data.enrolments.map((e) => ({
          ...e,
          date: kind === "Completions" ? e.finished : e.date,
        }));
  for (const x of source.filter(valid)) {
    const key = tickets ? x.status : x.course;
    const c = data.courses.find((c) => c.id === x.course);
    const group = (rows[key] ??= {
      label: tickets ? key : c?.live?.title,
      category: tickets
        ? ""
        : data.categories.find((a) => a.id === c?.live?.category)?.name,
      count: 0,
      sum: 0,
    });
    group.count++;
    group.sum += x.score || 0;
  }
  return [
    [
      ...(tickets ? ["Status"] : ["Course", "Category"]),
      kind,
      ...(ratings ? ["Average"] : []),
    ],
    ...Object.values(rows).map((x) => [
      x.label,
      ...(tickets ? [] : [x.category]),
      x.count,
      ...(ratings ? [(x.sum / x.count).toFixed(1)] : []),
    ]),
  ];
}
