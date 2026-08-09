import { spawn, spawnSync } from 'node:child_process';
import { accessSync, constants, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

export interface RunResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Run a command, returning stdout/stderr and exit code. Throws on spawn error. */
export function runCommand(
  bin: string,
  args: string[],
  opts: { cwd?: string; inputBuffer?: Buffer; timeoutMs?: number } = {},
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { cwd: opts.cwd });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => (stdout += d.toString()));
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    if (opts.inputBuffer) proc.stdin.end(opts.inputBuffer);
    const timer = opts.timeoutMs
      ? setTimeout(() => proc.kill('SIGKILL'), opts.timeoutMs)
      : null;
    proc.on('error', (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    proc.on('close', (code) => {
      if (timer) clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

/** Create a unique temp working dir; returns path and a cleanup fn. */
export function makeTempDir(prefix = 'pdftools-'): {
  dir: string;
  cleanup: () => void;
} {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Fallback PATH scan used when the `which` binary is unavailable. */
function findOnPath(bin: string): string | null {
  if (bin.includes('/')) {
    try {
      accessSync(bin, constants.X_OK);
      return bin;
    } catch {
      return null;
    }
  }
  for (const dir of (process.env.PATH || '').split(delimiter)) {
    if (!dir) continue;
    const candidate = join(dir, bin);
    try {
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}

/** Locate a binary on PATH; returns null if missing. */
export function which(bin: string): string | null {
  // Arg array (never a shell string) so the binary name is not interpolated.
  const res = spawnSync('which', [bin], { encoding: 'utf8' });
  if (res.error) return findOnPath(bin);
  if (res.status !== 0) return null;
  return res.stdout.trim() || null;
}
