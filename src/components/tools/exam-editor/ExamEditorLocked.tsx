import Link from 'next/link';
import { FileEdit, Lock, Sparkles, Crown, CheckCircle2 } from 'lucide-react';
import { PageContainer, Section, PageHeader, Card, ActionButton } from '@/components/layout/PageShell';

/**
 * Locked preview shown to free/anonymous users (never a 404). Describes the
 * tool and prompts an upgrade — the actual flow lives in ExamEditorClient.
 */
export default function ExamEditorLocked() {
  return (
    <PageContainer>
      <Section>
        <PageHeader
          title="Exam Editor"
          description="Fix and redesign exam paper headers with AI-assisted extraction."
          icon={FileEdit}
        />

        <div className="relative">
          {/* Blurred mock of the real tool UI */}
          <div className="pointer-events-none select-none blur-[3px] opacity-60">
            <Card className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-56 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
                  Header preview
                </div>
                <div className="space-y-3">
                  <div className="h-9 bg-gray-100 rounded-lg" />
                  <div className="h-9 bg-gray-100 rounded-lg" />
                  <div className="h-9 bg-gray-100 rounded-lg" />
                  <div className="h-20 bg-gray-100 rounded-lg" />
                </div>
              </div>
            </Card>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-24 bg-gray-100 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Upgrade overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <Card className="max-w-md text-center">
              <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 mb-4 mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-display font-semibold text-xl text-brand-dark mb-2">
                Exam Editor is a premium tool
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                Upload an exam PDF and let AI extract the header — school, subject, class, date
                and instructions — then pick a clean layout, add your logo, and regenerate a
                polished paper in seconds.
              </p>
              <ul className="text-left text-sm text-gray-600 space-y-1.5 mb-6 max-w-xs mx-auto">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> OCR + AI header extraction
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 5 Tanzanian header layouts
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Logo support &amp; one-click regenerate
                </li>
              </ul>
              <ActionButton>
                <Link href="/dashboard/subscription" className="flex items-center justify-center gap-2 w-full">
                  <Crown className="w-5 h-5" />
                  Upgrade to unlock
                </Link>
              </ActionButton>
              <p className="text-xs text-gray-400 mt-3 flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Already subscribed? Contact support if access is missing.
              </p>
            </Card>
          </div>
        </div>
      </Section>
    </PageContainer>
  );
}
