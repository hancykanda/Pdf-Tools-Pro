/**
 * Clerk -> Better Auth user import.
 *
 * WHAT THIS DOES
 *  1. Pulls every user from Clerk via the Backend API (GET /v1/users), paginated
 *     with a small delay between pages to respect rate limits.
 *  2. Reads a Clerk Dashboard user export CSV (Settings -> User Exports ->
 *     "Export All Users"). That CSV is the ONLY place Clerk exposes password
 *     hashes (the API does not), so it is a REQUIRED input.
 *  3. Merges the two sources keyed by Clerk user `id`: API gives email / name /
 *     image / metadata; CSV gives the bcrypt password hash.
 *  4. Inserts each user into the Better Auth `User` table and creates a
 *     `credential` account row (providerId "credential", issuer "local:credential")
 *     holding the bcrypt hash, so migrated users can sign in with their
 *     ORIGINAL password.
 *
 * SAFETY
 *  - This IMPORTS into the new system. Clerk is left fully intact; nothing is
 *    deleted or disabled here. You can verify logins before any cutover.
 *  - Idempotent: users are upserted by email and credential accounts by
 *    (issuer, accountId), so re-running will not create duplicates.
 *  - Failures are logged per-user and never abort the whole batch.
 *
 * USAGE
 *  - Needs a live DB (DATABASE_URL) and CLERK_SECRET_KEY in the environment.
 *  - Pass the CSV path:  npx tsx scripts/migrate-clerk-to-betterauth.ts --csv=clerk-users.csv
 *  - Add --dry-run to validate parsing/merging without writing to the DB.
 *
 * ⚠️ Do NOT run this until the schema migration has been applied AND you have
 *    the CSV export in hand. See the migration runbook in whatido.md.
 */
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

// tsx does not auto-load `.env`, but this script needs CLERK_SECRET_KEY and
// DATABASE_URL. Node 20.12+ can load it directly.
try {
  (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile?.(".env");
} catch {
  // ignore if unsupported or the file is absent
}

const CREDENTIAL_ISSUER = "local:credential";
const BATCH_SIZE = 50;
const PAGE_SIZE = 100;
const PAGE_DELAY_MS = 350;

type UserRole = "ADMIN" | "TEACHER" | "STUDENT";
const VALID_ROLES: readonly UserRole[] = ["ADMIN", "TEACHER", "STUDENT"] as const;
const DEFAULT_ROLE: UserRole = (process.env.DEFAULT_ROLE as UserRole) ?? "STUDENT";

function isRole(v: unknown): v is UserRole {
  return typeof v === "string" && (VALID_ROLES as readonly string[]).includes(v);
}

/** Mirror Clerk's server-side role resolution: publicMetadata wins, unsafe is
 *  clamped to non-admin, then the env default. */
function resolveRole(publicMeta: unknown, unsafeMeta: unknown): UserRole {
  if (isRole(publicMeta)) return publicMeta;
  if (isRole(unsafeMeta) && unsafeMeta !== "ADMIN") return unsafeMeta;
  return DEFAULT_ROLE;
}

/** Clerk exports bcrypt hashes, sometimes prefixed with `bcrypt$`. */
function normalizeBcryptHash(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withoutPrefix = trimmed.startsWith("bcrypt$") ? trimmed.slice("bcrypt$".length) : trimmed;
  return /^\$2[aby]\$/.test(withoutPrefix) ? withoutPrefix : null;
}

/* ----------------------------- CSV parsing ------------------------------ */
/** Minimal RFC-4180-ish CSV parser (handles quoted fields & escaped quotes). */
function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r\n|\n|\r/).filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  function splitLine(line: string): string[] {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const cells = splitLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = (cells[i] ?? "").trim();
    });
    return row;
  });
  return { headers, rows };
}

/** Find the CSV column whose header loosely matches one of the candidates. */
function pickColumn(headers: string[], candidates: string[]): string | null {
  for (const c of candidates) {
    const found = headers.find((h) => h.toLowerCase() === c.toLowerCase());
    if (found) return found;
  }
  return null;
}

/* --------------------------- Clerk API fetch ---------------------------- */
interface ClerkEmail {
  email_address: string;
  id: string;
  verification?: { status?: string }[];
}
interface ClerkUser {
  id: string;
  email_addresses?: ClerkEmail[];
  primary_email_address_id?: string;
  first_name?: string | null;
  last_name?: string | null;
  image_url?: string;
  public_metadata?: Record<string, unknown>;
  unsafe_metadata?: Record<string, unknown>;
}

async function fetchAllClerkUsers(): Promise<ClerkUser[]> {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error("CLERK_SECRET_KEY is required to fetch users from Clerk.");

  const users: ClerkUser[] = [];
  let offset = 0;
  const base = "https://api.clerk.com/v1/users";

  for (;;) {
    const url = `${base}?limit=${PAGE_SIZE}&offset=${offset}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    });
    if (!res.ok) {
      throw new Error(`Clerk API error ${res.status}: ${await res.text()}`);
    }
    const data = (await res.json()) as ClerkUser[];
    if (data.length === 0) break;
    users.push(...data);
    offset += data.length;
    if (data.length < PAGE_SIZE) break;
    await new Promise((r) => setTimeout(r, PAGE_DELAY_MS));
  }
  return users;
}

/* ------------------------------- main ----------------------------------- */
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const csvArg = args.find((a) => a.startsWith("--csv="));
  const csvPath = csvArg?.split("=")[1];

  console.log(dryRun ? "[DRY RUN] " : "", "Fetching users from Clerk...");
  const clerkUsers = await fetchAllClerkUsers();
  console.log(`Fetched ${clerkUsers.length} Clerk users.`);

  // The CSV (Clerk Dashboard user export) is the ONLY source of password
  // hashes. It is optional here: if omitted, users are imported without a
  // credential account (no password yet) and you can re-run with --csv later
  // to attach the bcrypt hashes idempotently.
  const hashesById = new Map<string, string>();
  if (csvPath) {
    console.log(`Reading CSV export: ${csvPath}`);
    const csv = parseCsv(readFileSync(csvPath, "utf8"));
    const idCol = pickColumn(csv.headers, ["id"]);
    const hashCol = pickColumn(csv.headers, ["password hash", "password hashes", "passwordhash", "hashed password"]);
    if (!idCol || !hashCol) {
      throw new Error(`CSV must contain an "id" column and a password-hash column. Found: ${csv.headers.join(", ")}`);
    }
    for (const row of csv.rows) {
      const id = row[idCol];
      if (id) hashesById.set(id, row[hashCol]);
    }
    console.log(`Loaded ${hashesById.size} password hashes from CSV.`);
  } else {
    console.warn(
      "No --csv provided: users will be imported WITHOUT passwords. Re-run with --csv=<path> to attach bcrypt password hashes.",
    );
  }

  const prisma = dryRun ? null : new PrismaClient();
  let imported = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < clerkUsers.length; i += BATCH_SIZE) {
    const batch = clerkUsers.slice(i, i + BATCH_SIZE);
    for (const cu of batch) {
      try {
        const emails = (cu.email_addresses ?? []).map((e) => e.email_address).filter(Boolean);
        const email = emails[0];
        if (!email) {
          console.warn(`[skip] Clerk user ${cu.id} has no email.`);
          skipped++;
          continue;
        }
        const role = resolveRole(cu.public_metadata?.role, cu.unsafe_metadata?.role);
        const name = [cu.first_name, cu.last_name].filter(Boolean).join(" ") || null;
        const image = cu.image_url || null;
        // Clerk's `email_addresses[].verification` is an object `{ status }` at
        // runtime (despite some typings showing an array) — handle both shapes.
        const verified = (cu.email_addresses ?? []).some((e: {
          verification?: { status?: string } | Array<{ status?: string }>;
        }) =>
          Array.isArray(e?.verification)
            ? e.verification.some((v: { status?: string }) => v?.status === "verified")
            : e?.verification?.status === "verified",
        );
        const passwordHash = normalizeBcryptHash(hashesById.get(cu.id));

        if (dryRun) {
          console.log(
            `[dry] ${email} role=${role} verified=${verified} hash=${passwordHash ? "yes" : "MISSING"} clerkId=${cu.id}`,
          );
          imported++;
          continue;
        }

        // Upsert the user row; keep any pre-existing role if already set.
        const user = await prisma!.user.upsert({
          where: { email },
          update: { name, image, emailVerified: verified, clerkId: cu.id },
          create: {
            email,
            name,
            image,
            emailVerified: verified,
            role,
            clerkId: cu.id,
          },
        });

        // Create the credential account (idempotent by issuer+accountId).
        if (passwordHash) {
          await prisma!.account.upsert({
            where: {
              issuer_accountId: { issuer: CREDENTIAL_ISSUER, accountId: user.id },
            },
            update: { password: passwordHash },
            create: {
              userId: user.id,
              accountId: user.id,
              providerId: "credential",
              issuer: CREDENTIAL_ISSUER,
              password: passwordHash,
            },
          });
        } else {
          console.warn(`[warn] ${email}: no valid bcrypt hash; user created without a password.`);
        }
        imported++;
      } catch (err) {
        failed++;
        console.error(`[fail] Clerk user ${cu.id}:`, (err as Error).message);
      }
    }
    console.log(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: imported=${imported} skipped=${skipped} failed=${failed}`);
  }

  console.log(`\nDone. imported=${imported} skipped=${skipped} failed=${failed}`);
  if (prisma) await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Migration aborted:", err);
  process.exit(1);
});
