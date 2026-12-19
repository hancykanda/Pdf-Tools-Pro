# Object storage — local, Cloudflare R2, Backblaze B2, AWS S3

The app uses a single storage module (`src/lib/storage.ts`) with a pluggable
backend. All call sites (`uploadFile`, `getFileUrl`, `getFileStream`,
`getFileStat`, `deleteFile`) work unchanged with either backend.

## Backend selection

```env
STORAGE_DRIVER="local"   # default — files in public/uploads, served at /uploads/*
STORAGE_DRIVER="s3"      # S3-compatible: Cloudflare R2, Backblaze B2, AWS S3, MinIO
```

The active driver is read at process start. Changing it requires a server
restart.

> **Important — public access:** `getFileUrl()` returns a directly-loadable
> URL. If you switch to S3, the bucket (or a CDN in front of it) must be
> **publicly readable**, or images/videos/papers will 403. Set
> `S3_PUBLIC_BASE_URL` to that public base URL. Premium files remain protected
> by the auth-checked `/api/premium/files/[...path]` download route, which
> streams objects through the server — those do not need to be public.

---

## 1. Cloudflare R2

1. **Create a bucket** in the Cloudflare dashboard → *R2 Object Storage* →
   *Create bucket*. Note the bucket name.
2. **Enable public access** (choose one):
   - Turn on *R2.dev subdomain* for quick testing, or
   - Attach a custom domain (e.g. `cdn.yourdomain.com`) under the bucket's
     *Settings → Public Access*.
3. **Create an API token** → *R2 Object Storage → Manage R2 API tokens* →
   *Create API token* with **Object Read & Write** permission scoped to your
   bucket. Copy the Account ID, Access Key ID, and Secret Access Key.

```env
STORAGE_DRIVER="s3"
S3_ENDPOINT="https://<ACCOUNT_ID>.r2.cloudflarestorage.com"
S3_REGION="auto"
S3_BUCKET="zevpdf-uploads"
S3_ACCESS_KEY_ID="<access key id>"
S3_SECRET_ACCESS_KEY="<secret access key>"
S3_FORCE_PATH_STYLE="false"
# Public base URL: your custom domain, or the R2.dev public URL (no trailing slash)
S3_PUBLIC_BASE_URL="https://cdn.yourdomain.com"
S3_KEY_PREFIX=""
```

R2 uses virtual-hosted-style URLs, so `S3_FORCE_PATH_STYLE=false`.

---

## 2. Backblaze B2

1. **Create a bucket** in the Backblaze web UI → *Buckets* → *Create a bucket*.
   Choose a unique name and region (e.g. `us-west-002`).
2. **Make it public** for direct file access: bucket *Settings* →
   *Bucket Information* → *Public Bucket*. B2 public URLs have the form
   `https://<bucket>.s3.<region>.backblazeb2.com/<key>`.
3. **Create an application key**: *App Keys* → *Add New Application Key*,
   granting access to your bucket with **Read and Write** permissions. Save the
   keyID and applicationKey.

```env
STORAGE_DRIVER="s3"
S3_ENDPOINT="https://s3.us-west-002.backblazeb2.com"
S3_REGION="us-west-002"
S3_BUCKET="zevpdf-uploads"
S3_ACCESS_KEY_ID="<keyID>"
S3_SECRET_ACCESS_KEY="<applicationKey>"
S3_FORCE_PATH_STYLE="true"
S3_PUBLIC_BASE_URL="https://zevpdf-uploads.s3.us-west-002.backblazeb2.com"
S3_KEY_PREFIX=""
```

B2 requires path-style requests, so `S3_FORCE_PATH_STYLE=true`.

> To serve B2 files through Cloudflare's free CDN (and avoid B2 egress fees),
> point a Cloudflare Worker or cache rule at the B2 public URL and set
> `S3_PUBLIC_BASE_URL` to your domain instead.

---

## 3. AWS S3

```env
STORAGE_DRIVER="s3"
S3_ENDPOINT=""                    # omit — SDK uses AWS endpoints
S3_REGION="us-east-1"
S3_BUCKET="zevpdf-uploads"
S3_ACCESS_KEY_ID="<AWS access key>"
S3_SECRET_ACCESS_KEY="<AWS secret>"
S3_FORCE_PATH_STYLE="false"
S3_PUBLIC_BASE_URL="https://zevpdf-uploads.s3.us-east-1.amazonaws.com"
```

Credentials can also come from the standard AWS credential chain (IAM role,
`~/.aws/credentials`, etc.) — leave the key fields blank to use that.

---

## 4. Verify the configuration

After editing `.env`, restart the server:

```bash
sudo systemctl restart zevpdf.service     # systemd deployment
# or: npm run build && npm start           # manual
```

Quick smoke test — upload a logo in the admin UI and confirm the returned URL
loads in a browser. For a deeper check:

```bash
node -e "
const {S3Client, ListBucketsCommand}=require('@aws-sdk/client-s3');
const c=new S3Client({region:process.env.S3_REGION,
  endpoint:process.env.S3_ENDPOINT||undefined,
  forcePathStyle:process.env.S3_FORCE_PATH_STYLE==='true',
  credentials:{accessKeyId:process.env.S3_ACCESS_KEY_ID,secretAccessKey:process.env.S3_SECRET_ACCESS_KEY}});
c.send(new ListBucketsCommand({})).then(r=>console.log(r.Buckets)).catch(e=>console.error(e));
" 
```

Run that with the S3 variables exported (e.g. `set -a; source .env; set +a`).

---

## Notes / troubleshooting

- **403 on uploaded files:** bucket is not public, or `S3_PUBLIC_BASE_URL` is
  wrong. Premium downloads go through the authenticated API route and are
  unaffected.
- **`InvalidAccessKeyId` on R2:** use the R2 API token keys, not your
  Cloudflare account global API key, and set region to `auto`.
- **`NoSuchKey` on B2:** usually caused by `S3_FORCE_PATH_STYLE=false`; it must
  be `true`.
- **Metadata:** upload metadata is stored as S3 object metadata (keys
  sanitized to safe header tokens). The local backend uses `.meta.json`
  sidecars.
- **Size limit:** `MAX_UPLOAD_BYTES` (default 50 MB) is enforced for both
  backends.
- **Key prefix:** `S3_KEY_PREFIX` is applied inside the bucket only; returned
  URLs include the prefix. Changing it later orphans existing objects.
