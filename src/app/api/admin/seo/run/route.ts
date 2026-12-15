import { spawn } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const LOCK = '/tmp/zevpdf-seo-run.lock';

function runningPid(): number | null {
  if (!existsSync(LOCK)) return null;
  try {
    const pid = Number(readFileSync(LOCK, 'utf8').trim());
    if (!pid) return null;
    process.kill(pid, 0);
    return pid;
  } catch {
    try {
      unlinkSync(LOCK);
    } catch {
      // ignore
    }
    return null;
  }
}

/** Queue one SEO run in the background (admin only). */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  const pid = runningPid();
  if (pid) {
    return NextResponse.json({ ok: true, alreadyRunning: true, pid });
  }

  const child = spawn('npx', ['--yes', 'tsx', 'scripts/seo/daily.ts'], {
    cwd: process.cwd(),
    detached: true,
    stdio: 'ignore',
    env: process.env,
  });
  child.unref();
  writeFileSync(LOCK, String(child.pid ?? ''));
  child.on('exit', () => {
    try {
      unlinkSync(LOCK);
    } catch {
      // ignore
    }
  });

  return NextResponse.json({ ok: true, started: true, pid: child.pid });
}