import Link from 'next/link';
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LineChart,
  CalendarClock,
  PlayCircle,
  ArrowRight,
} from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageShell';

const tiles = [
  {
    href: '/student/past-papers',
    title: 'NECTA Past Papers',
    description: 'Std 7, Form 2, Form 4 and Form 6 past papers with marking schemes.',
    icon: BookOpen,
    tint: 'bg-blue-50 text-blue-600',
  },
  {
    href: '/student/notes',
    title: 'Topic Notes',
    description: 'Syllabus notes organised level → subject → topic.',
    icon: GraduationCap,
    tint: 'bg-emerald-50 text-emerald-600',
  },
  {
    href: '/student/quizzes',
    title: 'Practice Quizzes',
    description: 'Instant marking and weak-topic tracking for every topic.',
    icon: ClipboardCheck,
    tint: 'bg-violet-50 text-violet-600',
  },
  {
    href: '/student/videos',
    title: 'Digital Learning',
    description: 'Watch teaching videos uploaded by your teachers.',
    icon: PlayCircle,
    tint: 'bg-rose-50 text-rose-600',
  },
  {
    href: '/student/planner',
    title: 'Study Planner',
    description: 'Plan study sessions and get reminders before they are due.',
    icon: CalendarClock,
    tint: 'bg-amber-50 text-amber-600',
  },
  {
    href: '/student/progress',
    title: 'Progress Dashboard',
    description: 'Scores, streaks, strong topics and the ones to revise.',
    icon: LineChart,
    tint: 'bg-cyan-50 text-cyan-600',
  },
];

export default function StudentHomePage() {
  return (
    <PageContainer>
      <PageHeader
        title="Student Hub"
        description="Everything you need to study, practise and track your progress."
        icon={GraduationCap}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {tiles.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="group rounded-2xl border border-gray-200 bg-white p-5 hover:border-brand-red/40 hover:shadow-md transition-all"
          >
            <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${tile.tint}`}>
              <tile.icon className="w-6 h-6" />
            </div>
            <h3 className="mt-3 font-display font-semibold text-brand-dark flex items-center gap-1">
              {tile.title}
              <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
            </h3>
            <p className="mt-1 text-sm text-gray-600">{tile.description}</p>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
