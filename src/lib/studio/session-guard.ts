/* Kódstúdió — /api/session védelmi segédfüggvények (1. kör, 5. tétel)
 * Tiszta függvények, hogy egységteszttel ellenőrizhetők legyenek.
 *
 * Háttér: korábban bármely weboldal, amit a felhasználó megnyitott, miközben
 * a stúdió localhoston futott, „simple request" POST-tal (text/plain,
 * előellenőrzés nélkül) felülírhatta a szerver-oldali mentést. Az
 * Origin-ellenőrzés + JSON-tartalomtípus-követelmény ezt zárja ki:
 * böngészőből a POST mindig küld Origin fejlécet, az application/json
 * pedig előellenőrzést (preflight) kényszerít ki, ami idegen originről
 * nem megy át. */

import path from 'path';

/** Loopback hostnév-e (localhost, 127.x, ::1)? */
export function isLoopbackHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return h === 'localhost' || h === '::1' || /^127\.\d+\.\d+\.\d+$/.test(h);
}

/** Host fejlécből a hostnév (port nélkül). */
export function hostnameOfHost(host: string | null): string {
  if (!host) return '';
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end > 0 ? host.slice(1, end) : host;
  }
  return host.split(':')[0];
}

/**
 * Engedélyezett-e a kérés Origin alapján?
 * - Origin nélkül: engedélyezett (nem böngésző kliens, pl. curl helyi
 *   ellenőrzéshez; böngészős POST mindig küld Origint).
 * - Origin "null" (sandboxolt iframe, file://): TILTOTT írásra.
 * - Egyébként az Origin hostjának egyeznie kell a Host fejlécével,
 *   loopback-álnevek (localhost ↔ 127.0.0.1) azonos porton cserélhetők.
 */
export function originAllowed(origin: string | null, host: string | null): boolean {
  if (!origin) return true;
  if (origin === 'null') return false;
  let o: URL;
  try {
    o = new URL(origin);
  } catch {
    return false;
  }
  if (!host) return false;
  if (o.host === host) return true;
  // loopback álnevek: localhost:3000 ↔ 127.0.0.1:3000
  const hostName = hostnameOfHost(host);
  const hostPort = host.includes(':') && !host.startsWith('[') ? host.split(':')[1] : '';
  const originPort = o.port || (o.protocol === 'https:' ? '443' : '80');
  if (isLoopbackHost(o.hostname) && isLoopbackHost(hostName)) {
    return !hostPort || hostPort === originPort;
  }
  return false;
}

/** Sec-Fetch-Site alapján egyértelműen idegen oldalról jön-e a kérés? */
export function crossSiteFetch(secFetchSite: string | null): boolean {
  return secFetchSite === 'cross-site';
}

/**
 * A session-mentés fájlútvonala. Rögzített hely, NEM cwd-függő:
 * korábban standalone futtatásnál a .next/standalone/db/ alá íródott,
 * és újrabuildnél eltűnt a „biztonsági mentés".
 * Sorrend: SESSION_FILE környezeti változó (abszolút útvonal),
 * különben ~/.kodstudio/studio-session.json.
 */
export function sessionFilePath(env: Record<string, string | undefined>, homeDir: string): string {
  const fromEnv = env.SESSION_FILE || env.STUDIO_SESSION_FILE;
  if (fromEnv) return path.isAbsolute(fromEnv) ? fromEnv : path.join(homeDir, fromEnv);
  return path.join(homeDir, '.kodstudio', 'studio-session.json');
}

/** Régi (cwd-függő) mentési hely — olvasáskor visszaesésként, migrációhoz. */
export function legacySessionFilePath(cwd: string): string {
  return path.join(cwd, 'db', 'studio-session.json');
}
