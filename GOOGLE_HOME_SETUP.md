# Google Home Integration Setup Guide

This guide will help you set up Google Home device integration for your Smart Home Portal.

## Prerequisites

- Google account
- Google Cloud account (free tier is sufficient)
- Basic understanding of OAuth 2.0

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Enter project name: `Smart Home Portal` (or your preferred name)
4. Click "Create"
5. **Note your Project ID** (shown in the project selector) - you'll need this later

## Step 2: Enable Home Graph API

1. In Google Cloud Console, go to **APIs & Services** → **Library**
2. Search for "Home Graph API"
3. Click on "Home Graph API"
4. Click **"Enable"**
5. Wait for the API to be enabled (may take a minute)

## Step 3: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **"+ CREATE CREDENTIALS"** → **"OAuth client ID"**
3. If prompted, configure the OAuth consent screen:
   - User Type: **External** (unless you have a Google Workspace)
   - App name: `Smart Home Portal`
   - User support email: Your email
   - Developer contact: Your email
   - Click **"Save and Continue"**
   - Scopes: Click **"Add or Remove Scopes"**
     - Search and add: `https://www.googleapis.com/auth/homegraph`
     - Click **"Update"** → **"Save and Continue"**
   - Test users: Add your Google account email
   - Click **"Save and Continue"**
4. Back to creating OAuth client:
   - Application type: **"Web application"**
   - Name: `Smart Home Portal Web Client`
   - Authorized redirect URIs:
     - Add: `http://localhost:3000/api/auth/google/callback`
     - Add: `http://localhost:3001/api/auth/google/callback` (if using port 3001)
   - Click **"Create"**
5. **Save the Client ID and Client Secret** - you'll need these

## Step 4: Get Access Token

You have two options:

### Option A: Using OAuth Playground (Easier for testing)

1. Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
2. Click the gear icon (⚙️) in top right
3. Check **"Use your own OAuth credentials"**
4. Enter your **Client ID** and **Client Secret**
5. In the left panel, find **"Home Graph API"**
6. Expand it and select: `https://www.googleapis.com/auth/homegraph`
7. Click **"Authorize APIs"**
8. Sign in with your Google account
9. Click **"Allow"** to grant permissions
10. Click **"Exchange authorization code for tokens"**
11. **Copy the "Access token"** - this is what you need for `GOOGLE_HOME_ACCESS_TOKEN`

### Option B: Using a Script (More automated)

See `scripts/get-google-token.js` for an automated script.

## Step 5: Configure Environment Variables

Add to your `.env.local` file:

```env
# Google Home API Credentials
GOOGLE_HOME_ACCESS_TOKEN=your_access_token_from_step_4
GOOGLE_CLOUD_PROJECT_ID=your_project_id_from_step_1
GOOGLE_CLIENT_ID=your_client_id_from_step_3
GOOGLE_CLIENT_SECRET=your_client_secret_from_step_3
```

## Step 6: Test the Integration

1. Restart your development server
2. Go to Devices page
3. Click **"Sync Google Home"**
4. Your Google Home devices should appear

## Troubleshooting

### "Access token expired"
- Access tokens expire after 1 hour
- Use the refresh token to get a new access token
- Or re-run the OAuth flow to get a new token

### "API not enabled"
- Make sure Home Graph API is enabled in Google Cloud Console
- Wait a few minutes after enabling for it to propagate

### "Invalid credentials"
- Double-check your Client ID and Client Secret
- Make sure redirect URIs match exactly

### "Permission denied"
- Make sure you've added your email as a test user in OAuth consent screen
- Make sure you've granted the `homegraph` scope

## Advanced: Refresh Token Setup

For production use, you'll want to implement refresh token handling:

1. When getting tokens, also save the refresh token
2. Use refresh token to get new access tokens automatically
3. Store refresh token securely (encrypted in database)

## API Limits

- Home Graph API has rate limits
- Free tier: 1,000 requests/day
- Paid tier available for higher usage

## Resources

- [Home Graph API Documentation](https://developers.home.google.com/cloud-to-cloud/overview)
- [OAuth 2.0 Guide](https://developers.google.com/identity/protocols/oauth2)
- [Google Cloud Console](https://console.cloud.google.com/)

