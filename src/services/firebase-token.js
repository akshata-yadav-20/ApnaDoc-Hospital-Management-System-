// Verifies Firebase ID tokens without the firebase-admin package.
// Uses Google's public X.509 certificates and Node's built-in crypto.
import { X509Certificate, verify as cryptoVerify } from 'node:crypto';

const CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const CLOCK_SKEW_SECONDS = 60;

let cachedCertificates = null;
let cacheExpiresAt = 0;

function decodeBase64Url(value) {
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

async function fetchCertificates(now) {
  if (cachedCertificates && now < cacheExpiresAt) {
    return cachedCertificates;
  }

  const response = await fetch(CERTS_URL, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Unable to download Firebase signing certificates (HTTP ${response.status}).`);
  }

  const certificates = await response.json();
  const maxAgeMatch = /max-age=(\d+)/.exec(response.headers.get('cache-control') || '');
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCertificates = certificates;
  cacheExpiresAt = now + maxAgeSeconds * 1000;
  return certificates;
}

// Returns the verified token payload, or null when the token is invalid.
// `certificates` is only used by tests to inject a known X.509 PEM map.
export async function verifyFirebaseIdToken(
  idToken,
  projectId,
  { now = Date.now(), certificates = null } = {}
) {
  if (typeof idToken !== 'string' || !projectId) return null;

  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  let header;
  let payload;
  try {
    header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;

  const trustedCertificates = certificates || (await fetchCertificates(now));
  const certificatePem = trustedCertificates[header.kid];
  if (!certificatePem) return null;

  let publicKey;
  try {
    publicKey = new X509Certificate(certificatePem).publicKey;
  } catch {
    return null;
  }

  const signedData = Buffer.from(`${parts[0]}.${parts[1]}`);
  const signature = decodeBase64Url(parts[2]);
  if (!cryptoVerify('RSA-SHA256', signedData, publicKey, signature)) {
    return null;
  }

  const nowSeconds = Math.floor(now / 1000);
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + CLOCK_SKEW_SECONDS) return null;
  if (
    typeof payload.auth_time !== 'number' ||
    payload.auth_time > nowSeconds + CLOCK_SKEW_SECONDS
  ) {
    return null;
  }

  return payload;
}
