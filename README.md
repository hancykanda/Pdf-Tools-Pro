This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Installation

### Prerequisites
- **Node.js 20+** and npm
- A **MySQL / MariaDB** database
- **Redis** (rate limiting + BullMQ premium job queue)
- **MinIO** (S3-compatible object storage for uploads)
- Native CLI tools used by several tools:
  - `qpdf` — protect / unlock PDF
  - `libreoffice` (writer/calc/impress) — Office ⇄ PDF conversions
  - `chromium` — Puppeteer and HTML → PDF
  - On Debian/Ubuntu:
    ```bash
    sudo apt-get update && sudo apt-get install -y qpdf libreoffice chromium
    ```
- **Python 3.10+** with `fastapi`, `uvicorn`, `opencv-python`, `numpy`, `pdf2image`, `Pillow` for the watermark-removal sidecar (only needed if you use `/api/tools/remove-watermark`).

### 1. Clone & install
```bash
git clone <repo-url> pdf-tools
cd pdf-tools
npm install
```

### 2. Configure environment
Copy the example env file and fill in real values (Clerk keys, DB/Redis/MinIO credentials, payment gateway secrets, Gemini key):
```bash
cp .env.example .env
# edit .env with your real values
```
Never commit `.env` (it is gitignored).

### 3. Database
Generate the Prisma client, sync the schema, then seed default data/plans:
```bash
npm run db:generate
npm run db:push      # or use migrations: npx prisma migrate dev
npm run db:seed      # creates default plan + admin settings (optional)
```

### 4. Run (development)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 5. Build & run (production)
```bash
NODE_ENV=production npm run build
npm run start
```

### 6. Docker (all-in-one)
The included `docker-compose.yml` starts the app, MySQL, Redis, MinIO and the Python watermark sidecar. It already overrides `DATABASE_URL`/`MINIO_ENDPOINT`/`REDIS_URL` to the compose service hostnames, and the image is built with `output: "standalone"` (set in `next.config.ts`), so it is self-contained:
```bash
docker compose up --build -d
```
The app healthcheck hits `/health`; the sidecar is reachable only on the internal Docker network (its `8001` port is not published).

### Environment variables
Key variables (see `.env.example` for the full list):
- `DATABASE_URL` — MySQL connection string.
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` — Clerk auth.
- `MINIO_ENDPOINT` / `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` / `MINIO_BUCKET` — object storage.
- `REDIS_URL` — Redis for rate limiting + BullMQ.
- `PAYMENT_GATEWAY` / `SNIPPE_*` / `CLICKPESA_*` / `MANUAL_WEBHOOK_SECRET` — subscription gateways.
- `PYTHON_SIDECAR_URL` — watermark sidecar URL.
- `GEMINI_API_KEY` — AI features.
- `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW` — public API rate limits (per IP, fail-open if Redis is down).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
