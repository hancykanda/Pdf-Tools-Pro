import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { AdminNav } from '@/components/dashboard/AdminNav';
import { AdminQuestionsEditor } from '@/components/cv/content/AdminQuestionsEditor';

export const dynamic = 'force-dynamic';

export default async function AdminCvQuestionsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') redirect('/sign-in');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">CV interview questions</h1>
        <p className="mt-1 text-muted-foreground">
          Edit the JSON files behind <code className="rounded bg-muted px-1.5 py-0.5">/cv/[country]/interview-questions/[job]</code>.
          Changes are written directly to <code className="rounded bg-muted px-1.5 py-0.5">content/cv/questions/</code>.
        </p>
      </div>

      <AdminNav />

      <AdminQuestionsEditor />
    </div>
  );
}
