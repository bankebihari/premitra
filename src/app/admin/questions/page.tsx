import { QuestionsManager } from "@/components/admin/QuestionsManager";
import { getSubjectOptions } from "@/lib/syllabus";

export const metadata = { title: "Questions" };
export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  // Subjects are editable under Exams & syllabus, so they are read per request.
  const subjects = await getSubjectOptions();
  return <QuestionsManager subjects={subjects} />;
}
