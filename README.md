# urgenZ

urgenZ adalah blog app dengan fokus pada artikel, kategori, komentar, profil pengguna, dan panel admin.

Fitur realtime forum/chat telah dihapus agar platform lebih sederhana, cepat, dan content-focused.

## Run Project

### 1) Install dependencies

```sh
npm install
```

### 2) Prisma migration + generate client

```sh
cd api
node ..\\node_modules\\prisma\\build\\index.js migrate dev --name init_blog_refactor
node ..\\node_modules\\prisma\\build\\index.js generate
```

### 3) Seed blog data

```sh
cd api
node ..\\node_modules\\ts-node\\dist\\bin.js prisma/seed-blog.ts
```

### 4) Run backend (NestJS via Nx)

```sh
 npx nx serve @org/api 
```

### 5) Run frontend (Next.js via Nx)

```sh
npx nx dev @org/web
```

Note: workspace path mengandung karakter `&`, sehingga wrapper `.bin` pada Windows PowerShell bisa gagal. Perintah di atas memakai entrypoint Node langsung untuk menghindari issue tersebut.

## Google Login (OAuth 2.0)

Endpoint flow:

- `GET /api/auth/google?returnUrl=/target-path` → redirect user ke Google Consent Screen
- `GET /api/auth/google/callback` → callback dari Google, validasi state, verifikasi token, login/create/link account, set cookie refresh token, redirect ke frontend callback
- `GET /auth/callback` (frontend page) → finalize session dengan `POST /api/auth/refresh`

Environment (API) yang perlu diisi:

- `GOOGLE_AUTH_ENABLED=true`
- `GOOGLE_CLIENT_ID=...`
- `GOOGLE_CLIENT_SECRET=...`
- `GOOGLE_CALLBACK_URL=http://localhost:3001/api/auth/google/callback`
- `GOOGLE_OAUTH_STATE_SECRET=...`
- `WEB_BASE_URL=http://localhost:3002`

Langkah setelah update schema:

```sh
cd api
node ..\\node_modules\\prisma\\build\\index.js migrate dev --name your_change_name
node ..\\node_modules\\prisma\\build\\index.js generate
```


## Generate a library

```sh
npx nx g @nx/js:lib packages/pkg1 --publishable --importPath=@my-org/pkg1
```

## Run tasks

To build the library use:

```sh
npx nx build pkg1
```

To run any task with Nx use:

```sh
npx nx <target> <project-name>
```

These targets are either [inferred automatically](https://nx.dev/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Versioning and releasing

To version and release the library use

```
npx nx release
```

Pass `--dry-run` to see what would happen without actually releasing the library.

[Learn more about Nx release &raquo;](https://nx.dev/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Keep TypeScript project references up to date

Nx automatically updates TypeScript [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) in `tsconfig.json` files to ensure they remain accurate based on your project dependencies (`import` or `require` statements). This sync is automatically done when running tasks such as `build` or `typecheck`, which require updated references to function correctly.

To manually trigger the process to sync the project graph dependencies information to the TypeScript project references, run the following command:

```sh
npx nx sync
```

You can enforce that the TypeScript project references are always in the correct state when running in CI by adding a step to your CI job configuration that runs the following command:

```sh
npx nx sync:check
```


s