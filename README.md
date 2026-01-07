# Smart Home Portal

A modern, mobile-first smart home control and automation portal built with Next.js, TypeScript, and TailwindCSS. Control and automate your Govee lights, Kasa switches, Tuya scene controllers, and Sonos speakers from a single unified interface.

## Features

### Core Functionality
- **Device Control**: Manage and control all your smart home devices from one place
- **Scene Management**: Create and execute scenes that control multiple devices simultaneously
- **Automations**: Set up automated routines based on time, device state, or manual triggers
- **Real-time Updates**: WebSocket support for instant device state updates
- **Mobile-First Design**: Fully responsive with mobile-optimized touch interactions

### Security
- **Passcode Authentication**: 4-digit passcode (3645) with rate limiting
- **Session Management**: Secure httpOnly cookies with expiration
- **API Key Encryption**: Encrypted storage of API credentials
- **Rate Limiting**: Protection against brute force attacks

### Theme Support
- **Dark Mode**: Full dark mode support with system preference detection
- **Light Mode**: Clean, GitHub-inspired light theme
- **Theme Persistence**: Your theme preference is saved

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS v4
- **UI Components**: shadcn/ui (Radix UI)
- **State Management**: React Query (@tanstack/react-query)
- **Database**: Supabase (PostgreSQL)
- **Theme**: next-themes
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account (for database)

### Installation

1. **Clone and install dependencies**
   ```bash
   cd smart-home-portal
   npm install
   ```

2. **Set up environment variables**
   
   Copy `env.local.example` to `.env.local` and fill in your values:
   ```bash
   cp env.local.example .env.local
   ```

   Required variables:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon key
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for server-side operations)
   - `SESSION_SECRET`: A random string for session encryption

3. **Set up Supabase database**
   
   Run the migrations in `supabase/migrations/`:
   ```bash
   # Using Supabase CLI
   npx supabase db push
   
   # Or manually run the SQL files in your Supabase SQL editor
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open the application**
   
   Navigate to [http://localhost:3000](http://localhost:3000)
   
   Login with passcode: **3645**

## Project Structure

```
smart-home-portal/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── devices/           # Device management pages
│   ├── scenes/           # Scene management pages
│   ├── automations/      # Automation pages
│   ├── settings/         # Settings page
│   └── login/            # Login page
├── components/
│   ├── ui/               # shadcn/ui components
│   ├── shared/          # Shared components
│   └── layout/          # Layout components
├── lib/
│   ├── devices/          # Device integration modules
│   ├── scenes.ts         # Scene execution logic
│   ├── automations.ts    # Automation engine
│   ├── auth.ts          # Authentication utilities
│   └── supabase.ts      # Supabase client
├── types/                # TypeScript type definitions
└── supabase/
    └── migrations/      # Database migrations
```

## Device Integration

### Supported Devices

- **Govee Lights**: REST API integration with rate limiting
- **Kasa Switches**: Local API with cloud fallback
- **Tuya Scene Controllers**: (Coming soon)
- **Sonos Speakers**: (Coming soon)

### Adding API Keys

1. Go to Settings page
2. Enter your API keys for each service
3. Keys are encrypted and stored securely in Supabase

## Development

### Running in Development Mode

```bash
npm run dev
```

### Building for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Mobile Optimization

The portal is built with a mobile-first approach:

- **Responsive Breakpoints**: Mobile (<640px), Tablet (640-1024px), Desktop (>1024px)
- **Touch Targets**: Minimum 44x44px for all interactive elements
- **Bottom Navigation**: Easy thumb access on mobile devices
- **PWA Support**: Installable as a Progressive Web App
- **Offline Support**: (Coming soon) Cache device states for offline access

## Security Notes

- The default passcode (3645) should be changed for production use
- API keys are encrypted at rest using Supabase pgcrypto
- Sessions expire after 24 hours
- Rate limiting protects against brute force attacks

## Roadmap

- [ ] Complete Tuya device integration
- [ ] Complete Sonos device integration
- [ ] Scene editor with drag-and-drop
- [ ] Visual automation builder
- [ ] WebSocket real-time updates
- [ ] Energy monitoring
- [ ] Voice assistant integration
- [ ] Multi-user support

## License

Private project - All rights reserved

## Support

For issues and questions, please refer to the project documentation or create an issue in the repository.
