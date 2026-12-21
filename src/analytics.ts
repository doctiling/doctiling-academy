import { track as vercelTrack } from "@vercel/analytics";

/**
 * Anonymous, cookie-less usage counts (Vercel Web Analytics): page views plus a few lesson events, so we know
 * whether the written lesson is read. Never personal data: only lesson ids and tab names.
 */
export function track(event: string, props: Record<string, string>): void {
  try { vercelTrack(event, props); } catch { /* analytics never breaks the page */ }
}
