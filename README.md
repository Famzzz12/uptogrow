# UPTOGROW

Static website for Cloudflare Pages with Supabase Authentication.

## Included features
- Responsive landing page
- Email/password sign-up and sign-in
- Google OAuth sign-in (requires provider setup in Supabase and Google Cloud)
- Email confirmation redirect to `https://uptogrow.my.id`
- Forgot-password email request
- Dedicated new-password page after opening a Supabase recovery link
- Private dashboard shown after successful login
- Sign out
- Supabase profile table SQL with Row Level Security

## 1. Supabase configuration

`config.js` currently contains the Supabase URL and publishable key supplied during setup. Verify that the project URL matches the URL shown in Supabase Project Settings → API. Never put a `service_role` or secret key in this file.

In Supabase Dashboard → Authentication → URL Configuration:
- Site URL: `https://uptogrow.my.id`
- Add Redirect URL: `https://uptogrow.my.id/**`

The Google OAuth provider must also be enabled in Authentication → Sign In / Providers. In Google Cloud, the authorized redirect URI must be the callback URL displayed by Supabase (usually `https://<project-ref>.supabase.co/auth/v1/callback`).

## 2. Email templates

In Authentication → Email Templates, use the Supabase `{{ .ConfirmationURL }}` variable for both Confirm signup and Reset Password templates. The app handles the recovery session and displays a page where the user can enter a new password.

## 3. SMTP

Custom SMTP is configured in Supabase Dashboard → Authentication → SMTP Settings. Keep SMTP credentials/API keys in Supabase only. Do not add them to `app.js`, `config.js`, GitHub, or the browser.

If using Resend, verify the sending domain in Resend first, then copy the exact SMTP host, port, username, and sender identity shown in the current Resend instructions. Do not use a Resend API key in frontend JavaScript.

## 4. Database

If the project profile table/trigger has not yet been created, run `schema.sql` once in Supabase SQL Editor. If it was already run successfully, do not run it repeatedly without checking existing policies first, because duplicate policy names can cause SQL errors.

## 5. Deploy

Upload the contents of this folder to the GitHub repository connected to Cloudflare Pages. Build command: blank. Build output directory: `/` (repository root when these files are at root).

After each update, wait for Cloudflare Pages deployment to complete, then test the production domain.

## Important limitations

This package implements the frontend and Supabase Auth flow. It cannot guarantee email delivery: delivery depends on Supabase SMTP configuration, sender-domain verification, provider limits, and DNS records. It also does not include a production product/workspace backend beyond the authenticated dashboard and profile table.
