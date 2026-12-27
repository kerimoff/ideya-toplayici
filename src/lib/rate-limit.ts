const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_IPS = 5000;

// Lives in one server instance's memory. Enough to slow down casual spam;
// use a shared store if the site ever needs a strict global limit.
const visits = new Map<string, { count: number; resetAt: number }>();

/** Returns 0 when the request is allowed, otherwise the number of seconds to wait. */
export function rateLimit(ip: string, now = Date.now()): number {
  // A Map keeps insertion order, so the oldest visits come first and we can stop early.
  for (const [key, visit] of visits) {
    if (visit.resetAt > now) break;
    visits.delete(key);
  }

  const visit = visits.get(ip);
  if (!visit) {
    if (visits.size >= MAX_TRACKED_IPS) visits.delete(visits.keys().next().value!);
    visits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return 0;
  }

  if (visit.count >= MAX_REQUESTS) return Math.ceil((visit.resetAt - now) / 1000);
  visit.count += 1;
  return 0;
}

export function resetRateLimit() {
  visits.clear();
}
