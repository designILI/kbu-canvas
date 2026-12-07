import ComingLater from "@/components/ComingLater";

const NAMES: Record<string, string> = {
  account: "Account and profile",
  courses: "All courses",
  calendar: "Calendar",
  inbox: "Inbox",
  help: "Help",
  grades: "Grades",
};

export default async function Soon({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <ComingLater what={NAMES[section] ?? "This page"} />
    </div>
  );
}
