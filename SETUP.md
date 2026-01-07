# Setup Guide

## Quick Start

### 1. Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Name**: Smart Home Portal (or any name)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to you
   - **Pricing Plan**: Free tier is fine for development

### 2. Get Supabase Credentials

Once your project is created:

1. Go to **Settings** → **API**
2. You'll see:
   - **Project URL** - Copy this to `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key - Copy this to `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key - Copy this to `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

### 3. Update .env.local

Open `.env.local` and replace the placeholder values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Run Database Migrations

You have two options:

#### Option A: Using Supabase CLI (Recommended)

```bash
# Install Supabase CLI if you haven't
npm install -g supabase

# Link to your project
npx supabase link --project-ref your-project-ref

# Push migrations
npx supabase db push
```

#### Option B: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Click on **SQL Editor**
3. Open `supabase/migrations/001_initial_schema.sql`
4. Copy and paste the entire SQL into the editor
5. Click **Run**
6. Repeat for `002_rls_policies.sql`

### 5. Start the Development Server

```bash
npm run dev
```

### 6. Access the Application

1. Open [http://localhost:3000](http://localhost:3000)
2. You'll be redirected to the login page
3. Enter passcode: **3645**

## Adding Device API Keys (Optional)

You can add device API keys later through the Settings page, or set them in `.env.local`:

### Govee API Key

1. Go to [https://developer.govee.com/](https://developer.govee.com/)
2. Sign up/login
3. Create an application
4. Get your API key
5. Add to `.env.local`: `GOVEE_API_KEY=your_key_here`

### Tuya API Credentials

1. Go to [https://developer.tuya.com/](https://developer.tuya.com/)
2. Create a cloud project
3. Get your Access ID and Access Secret
4. Add to `.env.local`:
   ```
   TUYA_ACCESS_ID=your_access_id
   TUYA_ACCESS_SECRET=your_access_secret
   ```

## Troubleshooting

### "Supabase URL or Anon Key is missing"

- Make sure `.env.local` exists in the project root
- Check that variable names start with `NEXT_PUBLIC_` for client-side variables
- Restart your development server after changing `.env.local`

### Database connection errors

- Verify your Supabase credentials are correct
- Make sure you've run the migrations
- Check that your Supabase project is active (not paused)

### Session/authentication issues

- Make sure `SESSION_SECRET` is set in `.env.local`
- Clear your browser cookies and try again
- Check browser console for errors

## Next Steps

Once everything is set up:

1. **Add Devices**: Go to Settings → API Keys to configure device integrations
2. **Create Rooms**: Organize your devices by room
3. **Create Scenes**: Set up scenes for common activities
4. **Set Up Automations**: Create automated routines

## Security Notes

- Never commit `.env.local` to git (it's already in `.gitignore`)
- Keep your `SUPABASE_SERVICE_ROLE_KEY` secret - it has admin access
- Change the default passcode (3645) for production use
- Use strong passwords for your Supabase database

