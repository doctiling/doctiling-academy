import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export interface GoogleIdentity { sub: string; email: string; name: string }

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** FR-002: signature (Google's JWKS), issuer, audience = our client id, expiry. Throws when any fails. */
export async function verifyGoogleIdToken(idToken: string, clientId: string, keys: JWTVerifyGetKey = JWKS): Promise<GoogleIdentity> {
  const { payload } = await jwtVerify(idToken, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId,
  });
  if (typeof payload.sub !== "string" || typeof payload.email !== "string") throw new Error("token sin sub/email");
  if (payload.email_verified === false) throw new Error("correo sin verificar");
  return { sub: payload.sub, email: payload.email, name: typeof payload.name === "string" ? payload.name : payload.email };
}
