# Student CP Prep Platform — Setup & Deployment Guide

This repository hosts a student competitive-programming study platform built with **React + Vite + Tailwind CSS + Supabase**, deployed for free on **GitHub Pages** (`https://scatterfahad.github.io/scatterfahad/`).

> **Strict Content Rule:** The platform starts **100% empty**. Students only see modules, notes, resources, and problems after **you** personally learn them and click **Approve & Publish** inside the **Admin Studio**.

---

## Step 1: Create Your Free Supabase Project (2 mins)

1. Go to https://supabase.com and sign in → click **New Project**.
2. Once ready, open **SQL Editor** in the left sidebar → click **New Query**.
3. Copy the entire contents of `supabase/schema.sql` and click **Run**.
4. In Supabase, go to **Project Settings → API** and copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public key** (`eyJ...`)
5. *(Recommended for instant student signups)* Go to **Authentication → Providers → Email**:
   - Keep **Email** enabled.
   - If you want students to log in immediately without waiting for email confirmation, you can toggle **Confirm email** off (or keep it on and set **Authentication → URL Configuration → Site URL** to `https://scatterfahad.github.io/scatterfahad/`).

---

## Step 2: Enable GitHub Pages & Add Secrets (2 mins)

1. Open your repo on GitHub: https://github.com/scatterfahad/scatterfahad
2. Go to **Settings → Secrets and variables → Actions → New repository secret** and add two secrets:
   - `VITE_SUPABASE_URL` → your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` → your Supabase `anon` public key
3. Go to **Settings → Pages**:
   - Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Go to **Actions → Deploy Study Platform to GitHub Pages → Run workflow** (or push any commit to `main`).
5. Your live website will be available at:
   `https://scatterfahad.github.io/scatterfahad/`

---

## Step 3: Make Yourself the Admin (30 seconds)

1. Open your live website and click **Create Account** to register with your own email.
2. Go to **Supabase → SQL Editor** and run:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'YOUR_EMAIL_HERE';
   ```
3. Refresh your website — the **Admin Dashboard** tab will appear in the top navigation bar.
   - Use **Content Studio** to draft and **Approve & Publish** modules, notes, resources, and problems only when you're ready.
   - Use **Student Progress** to inspect every registered student's completed lessons, solved problems, and daily/weekly targets.

---

## Running Locally in VS Code

```powershell
cd "e:\UTA Preparation\scatterfahad\site"
copy .env.example .env
# Paste your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY inside .env
npm.cmd install
npm.cmd run dev
```

---

## Connecting a `.com` Domain Later

1. Buy your `.com` domain and point its DNS records to GitHub Pages.
2. In GitHub **Settings → Pages → Custom domain**, enter `yourdomain.com` and enable **Enforce HTTPS**.
3. In GitHub **Settings → Secrets and variables → Actions → Variables**, add a repository variable:
   - `VITE_BASE_PATH` = `/`
4. Re-run the **Deploy Study Platform to GitHub Pages** workflow and update **Supabase → Authentication → URL Configuration → Site URL** to `https://yourdomain.com`.
