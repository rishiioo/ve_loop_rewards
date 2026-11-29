const User = require('../models/User');
const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy

// Google OAuth strategy configuration
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

let googleAuthHandler = (req, res) => {
  res.status(503).json({ success: false, code: 'OAUTH_NOT_CONFIGURED', message: 'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET env vars.' });
};
let googleCallbackHandler = (req, res) => {
  res.status(503).json({ success: false, code: 'OAUTH_NOT_CONFIGURED', message: 'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET env vars.' });
};

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: '/api/auth/google/callback',
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const { id, emails, name } = profile

          // Find existing user by Google ID
          let user = await User.findOne({ googleId: id })

          if (user) {
            return done(null, user)
          }

          // Find existing user by email
          const email = emails?.[0]?.value
          if (email) {
            user = await User.findOne({ email })
            if (user) {
              // Link Google account to existing user
              user.googleId = id
              await user.save()
              return done(null, user)
            }
          }

          // Create new user with Google profile
          const userName = name?.givenName || email?.split('@')[0] || 'Google User'

          user = await User.create({
            name: userName,
            email,
            googleId: id,
            // Password is not required for Google-authenticated users
            // We'll set a placeholder that can be overridden later
          })

          return done(null, user)
        } catch (error) {
          return done(error, false)
        }
      }
    )
  )

  // Serialize user for session
  passport.serializeUser((user, done) => {
    done(null, user._id)
  })

  // Deserialize user from session
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id).select('-passwordHash')
      done(null, user)
    } catch (error) {
      done(error, false)
    }
  })

  googleAuthHandler = passport.authenticate('google');
  googleCallbackHandler = passport.authenticate('google', { session: true });
}

module.exports = {
  googleAuth: googleAuthHandler,
  googleCallback: googleCallbackHandler,
}