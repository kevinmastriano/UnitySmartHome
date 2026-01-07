/**
 * Helper script to get Google Home API access token
 * 
 * Usage:
 * 1. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local
 * 2. Run: node scripts/get-google-token.js
 * 3. Follow the prompts to authorize and get tokens
 */

const readline = require('readline');
const https = require('https');
const http = require('http');
const { URL } = require('url');
const fs = require('fs');
const path = require('path');

// Simple .env.local parser (no dotenv dependency needed)
function loadEnvFile(filePath) {
  const env = {};
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          env[key.trim()] = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
        }
      }
    });
  } catch (error) {
    // File doesn't exist or can't be read
  }
  return env;
}

// Load environment variables from .env.local
const env = loadEnvFile(path.join(__dirname, '..', '.env.local'));

const CLIENT_ID = env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:8080/callback';
const SCOPE = 'https://www.googleapis.com/auth/homegraph';
const AUTH_URL = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(SCOPE)}&access_type=offline&prompt=consent`;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ Error: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set in .env.local');
  console.log('\nPlease add:');
  console.log('GOOGLE_CLIENT_ID=your_client_id');
  console.log('GOOGLE_CLIENT_SECRET=your_client_secret');
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, `http://${req.headers.host}`);
      
      if (url.pathname === '/callback') {
        const code = url.searchParams.get('code');
        if (code) {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <html>
              <body>
                <h1>Authorization successful!</h1>
                <p>You can close this window.</p>
                <script>window.close();</script>
              </body>
            </html>
          `);
          server.close();
          resolve(code);
        } else {
          res.writeHead(400, { 'Content-Type': 'text/plain' });
          res.end('Error: No authorization code received');
          server.close();
          resolve(null);
        }
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
      }
    });

    server.listen(8080, () => {
      console.log('✅ Local server started on http://localhost:8080');
    });
  });
}

async function exchangeCodeForTokens(code) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    });

    const options = {
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const tokens = JSON.parse(data);
          if (tokens.error) {
            reject(new Error(tokens.error_description || tokens.error));
          } else {
            resolve(tokens);
          }
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('\n🔐 Google Home API Token Generator\n');
  console.log('This script will help you get an access token for Google Home API.\n');
  
  console.log('📋 Steps:');
  console.log('1. A browser window will open');
  console.log('2. Sign in with your Google account');
  console.log('3. Grant permissions');
  console.log('4. You will be redirected back\n');

  await question('Press Enter to start...');

  console.log('\n🌐 Opening browser...');
  console.log(`\nIf browser doesn't open, visit this URL:\n${AUTH_URL}\n`);

  // Try to open browser (works on most systems)
  const { exec } = require('child_process');
  const platform = process.platform;
  let command;
  
  if (platform === 'darwin') {
    command = `open "${AUTH_URL}"`;
  } else if (platform === 'win32') {
    command = `start "" "${AUTH_URL}"`;
  } else {
    command = `xdg-open "${AUTH_URL}"`;
  }
  
  exec(command, (error) => {
    if (error) {
      console.log('⚠️  Could not open browser automatically. Please visit the URL above.');
    }
  });

  console.log('⏳ Waiting for authorization...');
  const code = await startServer();

  if (!code) {
    console.error('❌ Failed to get authorization code');
    rl.close();
    process.exit(1);
  }

  console.log('✅ Authorization code received');
  console.log('🔄 Exchanging for tokens...');

  try {
    const tokens = await exchangeCodeForTokens(code);
    
    console.log('\n✅ Success! Here are your tokens:\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📝 Add these to your .env.local file:\n');
    console.log(`GOOGLE_HOME_ACCESS_TOKEN=${tokens.access_token}`);
    if (tokens.refresh_token) {
      console.log(`GOOGLE_HOME_REFRESH_TOKEN=${tokens.refresh_token}`);
    }
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    console.log('⚠️  Note: Access tokens expire after 1 hour.');
    if (tokens.refresh_token) {
      console.log('✅ Refresh token saved - use it to get new access tokens.');
    }
    console.log('\n💡 Tip: Keep these tokens secure and never commit them to git!\n');

  } catch (error) {
    console.error('❌ Error exchanging code for tokens:', error.message);
    rl.close();
    process.exit(1);
  }

  rl.close();
}

main().catch(console.error);

