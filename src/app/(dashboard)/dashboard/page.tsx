import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  FileText,
  ShieldCheck,
  Users,
  CreditCard,
  BookOpen,
  ClipboardCheck,
  CalendarClock,
  LineChart,
  PlayCircle,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const freeTools = [
  { name: 'Merge PDF', href: '/tools/merge', icon: FileText },
  { name: 'Compress PDF', href: '/tools/compress', icon: FileText },
  { name: 'PDF to Word', href: '/tools/pdf-to-word', icon: FileText },
  { name: 'Split PDF', href: '/tools/split', icon: FileText },
  { name: 'PDF to JPG', href: '/tools/pdf-to-jpg', icon: FileText },
  { name: 'Organize PDF', href: '/tools/organize-pdf', icon: FileText },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  // School owners get their own dedicated console.
  if (user.role === 'SCHOOL_OWNER') {
    redirect('/owner');
  }

  if (user.role === 'STUDENT') {
    const [attemptAgg, openPlan, paperCount, noteCount, videoCount] = await Promise.all([
      prisma.quizAttempt.aggregate({
        where: { userId: user.id },
        _count: { _all: true },
        _avg: { score: true },
      }),
      prisma.studyPlanItem.count({ where: { userId: user.id, completed: false } }),
      prisma.pastPaper.count(),
      prisma.note.count({ where: { published: true } }),
      prisma.videoLesson.count({ where: { published: true } }),
    ]);

    const quickLinks = [
      { href: '/student/past-papers', label: 'Past papers', value: paperCount, icon: BookOpen },
      { href: '/student/notes', label: 'Notes', value: noteCount, icon: FileText },
      { href: '/student/videos', label: 'Video lessons', value: videoCount, icon: PlayCircle },
      { href: '/student/quizzes', label: 'Practice quizzes', value: attemptAgg._count._all, icon: ClipboardCheck },
      { href: '/student/planner', label: 'Open study tasks', value: openPlan, icon: CalendarClock },
      {
        href: '/student/progress',
        label: 'Average score',
        value: `${Math.round(attemptAgg._avg.score ?? 0)}%`,
        icon: LineChart,
      },
    ];

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="font-display font-bold text-3xl text-foreground">
            Welcome back{user.name ? `, ${user.name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-muted-foreground mt-1">Keep going — your study hub is ready.</p>
        </div>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-white">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Student Hub</p>
                <p className="text-sm text-muted-foreground">
                  Past papers, notes, quizzes, videos, a study planner and your progress.
                </p>
              </div>
            </div>
            <Button asChild>
              <Link href="/student">
                Open Student Hub <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-2xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-md transition-all"
            >
              <item.icon className="w-5 h-5 text-primary" />
              <p className="mt-3 text-2xl font-bold text-foreground">{item.value}</p>
              <p className="text-sm text-muted-foreground">{item.label}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (user.role === 'ADMIN') {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="font-display font-bold text-3xl text-foreground">Welcome back, Admin</h1>
          <p className="text-muted-foreground mt-1">
            You have full administrative access to the platform.
          </p>
        </div>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center justify-between py-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Admin Console</p>
                <p className="text-sm text-muted-foreground">
                  Manage users, plans, subscriptions, content, branding and payment gateways.
                </p>
              </div>
            </div>
            <Button asChild>
              <Link href="/dashboard/admin">
                Open Console <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">User Management</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">View, search, and change user roles.</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/admin/users">Open <ArrowRight className="w-4 h-4" /></Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Plans &amp; Subscriptions</CardTitle>
              <CreditCard className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Configure plans and oversee billing.</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/admin/plans">Open <ArrowRight className="w-4 h-4" /></Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Site Settings</CardTitle>
              <ShieldCheck className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Branding, logo, and payment gateways.</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/admin/settings">Open <ArrowRight className="w-4 h-4" /></Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    );
  }

  // TEACHER
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-3xl text-foreground">
          Welcome back, {user.name || 'Teacher'}!
        </h1>
        <p className="text-muted-foreground mt-1">
          Your AI-powered teacher workspace.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subscription</CardTitle>
            <CardDescription>Your premium plan status</CardDescription>
          </CardHeader>
          <CardContent>
            {user.subscriptionActive ? (
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                <div>
                  <p className="font-medium text-emerald-700">Active</p>
                  <p className="text-sm text-muted-foreground">
                    All premium teacher tools are unlocked.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <AlertCircle className="w-8 h-8 text-amber-500" />
                <div>
                  <p className="font-medium text-amber-700">No active plan</p>
                  <p className="text-sm text-muted-foreground">
                    Subscribe to unlock AI PDF Editor, Exam Generator and more.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            {user.subscriptionActive ? (
              <Button asChild variant="outline" className="w-full">
                <Link href="/dashboard/subscription">
                  <CreditCard className="w-4 h-4" />
                  Manage subscription
                </Link>
              </Button>
            ) : (
              <Button asChild className="w-full">
                <Link href="/dashboard/subscription">
                  <Sparkles className="w-4 h-4" />
                  Subscribe now
                </Link>
              </Button>
            )}
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Premium Tools</CardTitle>
            <CardDescription>AI-powered teacher workspace</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              'AI PDF Editor',
              'Exam Generator',
              'Exam Editor',
              'Question Bank',
              'Lesson Plans',
              'OCR + Organize',
            ].map((t) => (
              <div key={t} className="flex items-center gap-2 text-sm">
                <Sparkles className={user.subscriptionActive ? 'w-4 h-4 text-primary' : 'w-4 h-4 text-amber-500'} />
                <span className={user.subscriptionActive ? '' : 'text-muted-foreground'}>{t}</span>
                {!user.subscriptionActive && <Badge variant="warning" className="ml-auto">Locked</Badge>}
              </div>
            ))}
          </CardContent>
          <CardFooter>
            <Badge variant="outline" className="font-normal">
              {user.subscriptionActive ? 'Unlocked' : 'Requires subscription'}
            </Badge>
          </CardFooter>
        </Card>
      </div>

      <div>
        <h2 className="font-display font-semibold text-xl text-foreground mb-3">Free tools</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {freeTools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex items-center gap-3 bg-white p-4 rounded-xl border border-border shadow-sm hover:border-primary/30 hover:shadow-md transition-all"
            >
              <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                <tool.icon className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium text-foreground">{tool.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
