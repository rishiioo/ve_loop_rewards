const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

exports.verifyGoogleToken = async (credential) => {
  const ticket = await client.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const p = ticket.getPayload();
  if (!p.email_verified) throw new Error("Google email not verified");
  return {
    googleId: p.sub,
    email: p.email.toLowerCase(),
    name: p.name || p.email.split("@")[0],
  };
};
