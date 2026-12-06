# Supabase CMS & Gemini AI Agent Setup

This folder contains the database migration and Edge Function for `My_Portfolio`'s Option B setup (keeping the React/Vite frontend on GitHub Pages).

## 1. Create Supabase Project & Database Schema
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and run the entire contents of [`migrations/001_portfolio_cms.sql`](./migrations/001_portfolio_cms.sql).
   - Creates `admin_users`, `achievements`, `projects`, `certificates`, and `skills` with public read + admin-only write RLS policies.
   - Creates the `portfolio-assets` Storage bucket for certificate images and PDFs.

## 2. Create Your Single Admin Account
1. In Supabase Dashboard -> **Authentication -> Users**, click **Add user -> Create new user** with your email and password (enable **Auto Confirm User**).
2. Disable public signups in **Authentication -> Sign In / Providers** (turn off **Allow new users to sign up**) so nobody else can register.
3. Copy your user's **UID** from the Users table and run this in the SQL Editor:
   ```sql
   INSERT INTO public.admin_users (user_id) VALUES ('PASTE-YOUR-USER-UUID-HERE');
   ```

## 3. Deploy the Gemini AI Edge Function
Install/login with the Supabase CLI (or deploy from Dashboard), link your project, set your Gemini key secret, and deploy:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
npx supabase functions deploy portfolio-agent --no-verify-jwt
```
> Note: `portfolio-agent` validates the caller's JWT and `admin_users` membership directly inside the function (`supabaseClient.auth.getUser()`), so `--no-verify-jwt` avoids gateway CORS/preflight issues while remaining strictly admin-authenticated.

## 4. Configure Frontend Environment Variables
Add these to your local `My_Portfolio/.env` (for local testing) and **GitHub Repository -> Settings -> Secrets and variables -> Actions** (for GitHub Pages CI/CD):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

## 5. Seed Existing Data & Use Admin Panel
1. Open your portfolio and visit `#/admin` (or press `Ctrl + Shift + A` / `Cmd + Shift + A`).
2. Sign in with your Supabase admin email & password.
3. Click **Seed Initial Data to Supabase** to import your existing 9 achievements, 14 projects, 10 certificates, and 21 skills in one click.
4. Use the **AI Agent** tab to add or update entries with natural language or by dropping a certificate image/PDF!
