import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import ExamEditorClient from '@/components/tools/exam-editor/ExamEditorClient';
import ExamEditorLocked from '@/components/tools/exam-editor/ExamEditorLocked';

export const dynamic = 'force-dynamic';

export default async function ExamEditorPage() {
  const user = await getCurrentUser();
  const premium = hasPremiumAccess(user);
  if (!premium) return <ExamEditorLocked />;
  return <ExamEditorClient />;
}
