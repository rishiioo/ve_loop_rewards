---
name: google-login-implementation
description: Google OAuth login implementation for VE Loop Rewards backend
metadata:
  type: project
---

Google login (OAuth 2.0) was implemented for the VE Loop Rewards backend.

## Changes Made

### 1. Installed Dependencies
- `passport` and `passport-google-oauth20`

### 2. Created: `src/services/google-auth.service.js`
- Configures Passport's Google OAuth20 strategy
- Handles finding/creating users from Google profile data
- Links Google accounts to existing users by email
- Creates new users for Google signups
- Session serialization/deserialization

### 3. Updated: `src/models/User.js`
- Added `googleId` field (unique, sparse) to store Google user IDs

### 4. Updated: `src/routes/auth.js`
- Added `GET /api/auth/google` - Initiates Google OAuth login
- Added `GET /api/auth/google/callback` - Handles OAuth callback

### 5. Updated: `.env` and `.env.example`
- Added `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` placeholders
- Documented how to get credentials from Google Cloud Console

## How It Works

1. User clicks "Sign in with Google" → redirects to `/api/auth/google`
2. Google OAuth flow - user selects account
3. Callback at `/api/auth/google/callback`:
   - Existing user by Google ID → log in
   - Existing user by email → link Google account
   - New user → create account with Google profile data
4. JWT token returned, user logged in

## Setup Instructions

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create OAuth 2.0 credentials for a Web application
3. Set authorized redirect URI to `http://localhost:5000/api/auth/google/callback` (dev) or your production URL
4. Add credentials to `.env`
5. Frontend: link to `/api/auth/google`

The implementation supports both new users signing up with Google and existing users linking their Google account.