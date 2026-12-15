# DocHub

DocHub is a lightweight collaborative document editor built with React, Vite, TypeScript, Tiptap, Tailwind CSS, and Supabase.

## Local setup

```bash
npm install
copy .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

The publishable key is intended for browser applications. Never put a Supabase secret/service-role key in `.env.local` or frontend source.

## Supabase setup

1. Open the Supabase Dashboard and select the project.
2. Go to **SQL Editor → New query**.
3. Copy and run [supabase/migrations/0001_dochub.sql](./supabase/migrations/0001_dochub.sql).
4. Go to **Authentication → Providers → Email** and enable Email provider.
5. Choose whether email confirmation is required. If enabled, users must confirm before signing in.
6. Go to **Authentication → URL Configuration** and set the Site URL to the deployed frontend URL. Add `http://localhost:5173` under Redirect URLs for local testing.

The migration creates profiles, documents, document collaborators, indexes, user-profile synchronization, document update timestamps, RLS policies, and secure sharing functions. It does not delete existing tables or user data.

## Available commands

```bash
npm run dev       # local development
npm test          # Vitest tests
npm run lint      # ESLint
npm run build     # TypeScript check and production build
npm run preview   # preview the production build
```

## Deployment

For Vercel or Cloudflare Pages:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as production environment variables.
- Add the final deployment URL to Supabase **Authentication → URL Configuration → Redirect URLs**.

No deployment or Git push is performed by this project setup.
