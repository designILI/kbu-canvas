// A sample class list for the TA view. "Sample Student" is the student whose pages the prototype
// shows (their hand-ins and grades are real on this device); the others are numbered placeholders.
import { ME } from "./courseContent";

export type RosterEntry = { id: string; label: string; sample: boolean; waiting?: boolean; auditing?: boolean };

export function rosterFor(batch: string): RosterEntry[] {
  const size = batch === "Batch 1" ? 9 : 12; // placeholder class sizes (to confirm: "students")
  return [
    { id: ME, label: "Sample Student", sample: true },
    ...Array.from({ length: size - 1 }, (_, i) => ({ id: `s${i + 2}`, label: `Student ${String(i + 2).padStart(2, "0")}`, sample: false })),
    { id: "audit-1", label: "Sample Audit Student", sample: true, auditing: true },
  ];
}

/** Placeholder: did a numbered student hand in? (Fixed pattern so the screens stay the same.) */
export function placeholderHandedIn(studentIndex: number, assignmentIndex: number): boolean {
  return (studentIndex * 7 + assignmentIndex * 3) % 5 !== 0;
}
