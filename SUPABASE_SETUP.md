# Supabase API Keys Setup Guide

## Which Keys Do I Need?

Based on the Supabase dashboard you're viewing, here's what to copy:

### 1. Project URL
- Look for your **Project URL** (usually at the top of the Settings page or in Project Settings)
- Format: `https://xxxxx.supabase.co`
- This goes in: `NEXT_PUBLIC_SUPABASE_URL`

### 2. Publishable Key (for NEXT_PUBLIC_SUPABASE_ANON_KEY)
- From the **"Publishable key"** section you're viewing
- Copy the key that starts with `sb_publishable_...`
- This is safe to use in the browser/client-side
- This goes in: `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Secret Key (for SUPABASE_SERVICE_ROLE_KEY)
- Scroll down to the **"Secret keys"** section
- Click on the secret key (it will be hidden/masked)
- Copy the key that starts with `sb_...` (different from publishable)
- ⚠️ **Keep this secret!** Never expose it in client-side code
- This goes in: `SUPABASE_SERVICE_ROLE_KEY`

## Alternative: Using Legacy Keys

If you prefer to use the legacy format (which also works), switch to the **"Legacy anon, service_role API keys"** tab:

- **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`

## Your .env.local Should Look Like:

```env
# Project URL (get from Project Settings)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co

# Publishable key (from the "Publishable key" section)
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_k5V-s7Y1wtfnVi2aYeuDLw_Wyhae...

# Secret key (from the "Secret keys" section - click to reveal)
SUPABASE_SERVICE_ROLE_KEY=sb_xxxxx_secret_key_here

# Session secret (already generated)
SESSION_SECRET=a5c9a04f56fc2bdf24dde2f807e68ab9d7355c8d163c50b910b28c19d9786c93

NODE_ENV=development
```

## Quick Copy Steps:

1. **Project URL**: 
   - Go to **Project Settings** → **General**
   - Copy the "Reference ID" or look for the URL in the API section

2. **Publishable Key**:
   - You're already on the right page!
   - Click the **copy icon** next to the publishable key
   - Paste into `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. **Secret Key**:
   - Scroll down to **"Secret keys"** section
   - Click **"+ New secret key"** if you don't have one, or click to reveal existing one
   - Copy the secret key
   - Paste into `SUPABASE_SERVICE_ROLE_KEY`

## Security Notes:

- ✅ **Publishable keys** (`sb_publishable_...`) are safe for client-side use
- ⚠️ **Secret keys** (`sb_...`) must NEVER be exposed in client-side code
- The `NEXT_PUBLIC_` prefix means it will be exposed to the browser - only use publishable keys there
- Secret keys should only be used in API routes (server-side)

## After Adding Keys:

1. Save your `.env.local` file
2. **Restart your dev server** (`npm run dev`)
3. The app should now connect to Supabase!

