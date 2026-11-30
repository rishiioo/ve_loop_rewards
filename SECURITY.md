# Security Documentation

## Authentication Security

### Password Requirements
- Minimum 6 characters, maximum 128 characters
- Stored using bcrypt with 10 salt rounds
- Passwords are never logged or exposed in API responses

### JWT Security
- JWT_SECRET must be set in production environment
- JWT_EXPIRES_IN defaults to '1d' (1 day)
- Tokens with a `purpose` claim are rejected in the `protect` middleware — reset-password tokens cannot be used as login tokens
- Tokens are verified and decoded; the `purpose` field is explicitly checked to prevent token reuse across flows

### Rate Limiting
- **Auth endpoints** (login, register, google): 20 requests per 15 minutes in production, 200 in development
- **Streak endpoints** (daily-streak): 300 requests per 15 minutes in production, 2000 in development
- **Forgot-password endpoint**: 300 requests per 15 minutes in production, 2000 in development
- Rate limit headers are sent in standard format (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`)

### Input Validation
- All request bodies are validated using express-validator
- Email format validation on register, login, and forgot-password
- Password length validation (6-128 characters) on reset-password
- Token purpose validation on reset-password GET and POST endpoints

### Google OAuth
- Google ID tokens are verified via the google-auth-library
- Only the ID token approach is used (no redirect URIs needed)
- `GOOGLE_CLIENT_ID` must be configured in backend env vars
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` must be configured in frontend env vars
- Disabled users (`isActive: false`) receive a 403 USER_DISABLED response

### Data Sanitization
- `express-mongo-sanitize` is used to prevent NoSQL injection
- `xss-clean` is used to prevent XSS attacks
- All inputs are sanitized before database operations

### Audit Logging
- Auth events (REGISTER, LOGIN, GOOGLE_LOGIN) are logged via the `log` helper
- Streak claims (CLAIM_REQUEST, CLAIM_SUCCESS, CLAIM_REJECTED, INVALID_CLAIM, DUPLICATE_CLAIM) are logged
- All audit logs are written outside of MongoDB transactions to survive rollbacks
- Audit log entries include code, requestedDay, and relevant context for debugging

### Environment Variables
- Never commit real secrets to version control
- `.env` files are git-ignored (`.env*` with `!.env.example` exception)
- `.env.example` files are tracked and contain only placeholder values
- Required env vars: PORT, MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, NODE_ENV, FRONTEND_URL, DEFAULT_START_BALANCE, ENABLE_DEV_TIME_TRAVEL, GOOGLE_CLIENT_ID, RESEND_API_KEY, FROM_EMAIL