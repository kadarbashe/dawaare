import { format_date } from "@/lib/format";
import { due_status } from "@/utils/helpers";

/** "Due 12 Dec 2026, 3 days late" */
export default function DueDate({ date }: { date: Date }) {
  const due = due_status(date);
  return (
    <>
      Due {format_date(date)},{" "}
      <span className={due.late ? "font-medium text-danger" : undefined}>
        {due.text}
      </span>
    </>
  );
}
