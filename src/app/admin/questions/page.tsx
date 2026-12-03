import { QuestionsManager } from "@/components/admin/QuestionsManager";
import { getSubjectOptions } from "@/lib/syllabus";

export const metadata = { title: "Questions" };
export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage({
  searchParams,
}: PageProps<"/admin/questions">) {
  // Subjects are editable under Exams & syllabus, so they are read per request.
  const [subjects, query] = await Promise.all([getSubjectOptions(), searchParams]);
  const test = typeof query.test === "string" ? query.test : "";

  return <QuestionsManager subjects={subjects} initialTestId={test} />;
}
