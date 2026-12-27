import { expect, it } from "vitest";
import nextConfig from "../next.config";

it("sends the security headers on every page", async () => {
  const [rule] = (await nextConfig.headers?.()) ?? [];
  expect(rule.source).toBe("/:path*");

  const headers = Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
  expect(headers).toMatchObject({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": expect.stringContaining("camera=()"),
    "Content-Security-Policy": expect.stringContaining("frame-ancestors 'none'"),
  });
});
