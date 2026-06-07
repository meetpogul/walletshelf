# Supabase SSO (OAuth) Setup Guide

This guide covers the manual steps required to set up Google and GitHub Social Sign-On (SSO) for the Expense Manager application in the Supabase Dashboard.

## 1. Get OAuth Credentials

### Google OAuth Credentials

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Go to **APIs & Services > Credentials**.
4. Click **Configure Consent Screen** (if not already done), choose **External**, fill in the required fields, and add the scopes `.../auth/userinfo.email` and `.../auth/userinfo.profile`.
5. Under **Credentials**, click **Create Credentials > OAuth client ID**.
6. Select **Web application** as the application type.
7. Add Authorized redirect URIs:
   - For local development: `https://<YOUR_SUPABASE_REF_ID>.supabase.co/auth/v1/callback`
8. Copy the generated **Client ID** and **Client Secret**.

### GitHub OAuth Credentials

1. Go to your GitHub profile and navigate to **Settings > Developer settings > OAuth Apps**.
2. Click **New OAuth App**.
3. Set the **Homepage URL** to your app's home (e.g. `http://localhost:3000`).
4. Set the **Authorization callback URL** to:
   - For local development: `https://<YOUR_SUPABASE_REF_ID>.supabase.co/auth/v1/callback`
5. Click **Register application**.
6. Copy the **Client ID** and generate a new **Client Secret** to copy.

---

## 2. Configure Supabase Dashboard

1. Open the [Supabase Dashboard](https://supabase.com/dashboard/) and go to your project.
2. Navigate to **Authentication > Providers** in the sidebar.

### Google Provider

1. Scroll down to **Google** and toggle it on.
2. Enter the **Client ID** and **Client Secret** obtained from Google Cloud Console.
3. Keep the default settings and click **Save**.

### GitHub Provider

1. Scroll down to **GitHub** and toggle it on.
2. Enter the **Client ID** and **Client Secret** obtained from GitHub.
3. Click **Save**.

---

## 3. Configure Redirect URLs

1. Go to **Authentication > Redirect URLs**.
2. Set **Site URL** to:
   - For local development: `http://localhost:3000` (or your hosted production URL).
3. Add to **Additional Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/`

---

## 4. Local Environment Configuration

Add the following variable to your `.env.local` file:

```env
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

When deploying to production, update this variable to match your live domain.
