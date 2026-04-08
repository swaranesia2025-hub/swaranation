# Serverless Architecture Fix — Urgenz Blog API

## Root Cause Analysis

Error `MaxClientsInSessionMode: max clients reached - in Session mode max clients are limited to pool_size` disebabkan oleh kombinasi tiga masalah:

| # | Masalah | Dampak |
|---|---------|--------|
| 1 | **DATABASE_URL memakai Session Mode** (port `5432` pooler Supabase) | Koneksi tidak dilepas antar request → pool cepat habis |
| 2 | **Hanya `Pool` yang disimpan di `globalThis`**, bukan `PrismaClient` | Tiap cold start bikin client baru yang bisa double-connect |
| 3 | **Typo `y`** di `prisma.service.ts` line 19 | `getNumericEnv` selalu return fallback → pool size tidak bisa dikonfigurasi |

---

## Perubahan yang Dilakukan

### 1. `prisma/schema.prisma` & `prisma.config.ts` — Prisma v7 Setup

Di Prisma v7, pengaturan koneksi dihapus dari `schema.prisma` dan dipindah ke config.
Karena aplikasi `PrismaService` di-runtime memakai `@prisma/adapter-pg` (yang langsung mengkonsumsi `pool` dengan `DATABASE_URL`), maka kita mengarahkan CLI (Prisma Migrate) untuk selalu memakai `DIRECT_URL`:

**`prisma.config.ts`**
```typescript
  datasource: {
    url: process.env["DIRECT_URL"],
  },
```

> **PENTING**: Prisma Migrate membutuhkan koneksi langsung (bukan via pgBouncer/Session mode), itulah mengapa config Prisma CLI diatur ke `DIRECT_URL`.

---

### 2. `.env` (dan Vercel Env Vars) — Switch ke Transaction Mode

```diff
- DATABASE_URL="...pooler.supabase.com:5432/postgres?sslmode=no-verify"
+ DATABASE_URL="...pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true"
```

**Perbedaan Session Mode vs Transaction Mode:**

| | Session Mode (port 5432) | Transaction Mode (port 6543) |
|-|--------------------------|------------------------------|
| Koneksi dilepas | Saat session berakhir | Setelah setiap transaksi |
| Cocok untuk | Server long-lived | **Serverless ✅** |
| Batas klien | Sangat ketat (`pool_size`) | Bisa scale jauh lebih tinggi |
| Prepared statements | ✅ Didukung | ❌ Tidak (gunakan `pgbouncer=true`) |

---

### 3. `src/prisma/prisma.service.ts` — Full Refactor

- Fix typo `y` yang menyebabkan `getNumericEnv` broken
- Deteksi serverless environment (`VERCEL=1`, `AWS_LAMBDA_FUNCTION_NAME`)
- `onModuleDestroy` tidak disconnect pool di serverless (pool harus survive warm invocation)
- Tambah `withRetry()` helper dengan exponential backoff untuk transient errors
- `Pool` config: `min: 0` agar idle connections benar-benar dilepas

---

### 4. `src/main.serverless.ts` — Single `initPromise` Pattern

```diff
- let app: INestApplication | null = null;
- async function bootstrap() { if (app) return; ... }
+ let initPromise: Promise<void> | null = null;
+ if (!initPromise) { initPromise = bootstrap().catch(err => { initPromise = null; throw err }); }
```

**Kenapa ini penting?** Pattern `if (app) return` punya race condition:
- Request 1 masuk, `app === null` → mulai bootstrap
- Request 2 masuk saat bootstrap belum selesai → `app` masih `null` → bootstrap **kedua**
- Dua NestJS instance pada Express server yang sama = crash/double handler

`initPromise` pattern memastikan hanya satu bootstrap berjalan.

---

### 5. Favicon/robots.txt Handler

```typescript
server.get(['/favicon.ico', '/favicon.png', '/robots.txt'], (_req, res) => {
  res.status(204).end();
});
```

Menghentikan 404 spam di log production dari browser dan crawler.

---

### 6. `findTrending` + Public Endpoints — `withRetry` + Query Optimization

`findTrending` sebelumnya pakai `include: postInclude` (berat, pakai multiple `_count` joins).
Diganti ke `select: postListSelect` + semua endpoint publik di-wrap `withRetry()`.

---

## ⚡ Langkah Update Vercel Environment Variables

> **WAJIB DILAKUKAN** — Perubahan `.env` lokal TIDAK otomatis tersinkron ke Vercel.

1. Buka **Vercel Dashboard** → Project `urgenzswarablog-api` → **Settings** → **Environment Variables**

2. Update / tambah variabel berikut:

   | Variable | Nilai |
   |----------|-------|
   | `DATABASE_URL` | `postgresql://postgres.qtzcltoosrrxzatvagsi:<PASSWORD>@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true` |
   | `DIRECT_URL` | `postgresql://postgres:<PASSWORD>@db.qtzcltoosrrxzatvagsi.supabase.co:5432/postgres?sslmode=require` |
   | `PRISMA_POOL_MAX` | `1` |
   | `PRISMA_POOL_IDLE_TIMEOUT_MS` | `10000` |
   | `PRISMA_POOL_CONNECT_TIMEOUT_MS` | `5000` |

3. Klik **Save** → **Redeploy** (tanpa cache)

---

## Checklist Verifikasi Setelah Deploy

- [ ] `GET /api/posts/trending?limit=5` → response 200
- [ ] Tidak ada log `MaxClientsInSessionMode` di Vercel Logs
- [ ] `GET /favicon.ico` → 204 No Content (bukan 404)
- [ ] Cold start → log `Database pool created` dan `Prisma connected`
- [ ] Warm invocation → tidak ada duplikasi log pool/connect

---

## Rekomendasi Lanjutan

### Aktifkan Redis untuk view cooldown (direkomendasikan untuk mengoptimalkan DB)
Daftar [Upstash](https://upstash.com) (gratis tier) → set di Vercel:
```
VIEWS_REDIS_URL=rediss://default:PASSWORD@HOST.upstash.io:6380
```
Ini mencegah `trackArticleView` membuat transaksi DB berlebihan saat banyak traffic.
