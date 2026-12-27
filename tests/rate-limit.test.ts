import { beforeEach, expect, it } from "vitest";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

beforeEach(resetRateLimit);

function use(ip: string, times: number, now: number) {
  for (let i = 0; i < times; i++) rateLimit(ip, now);
}

it("forgets only the oldest address once 5000 are tracked", () => {
  use("oldest", 5, 0);
  use("second", 5, 0);
  for (let i = 0; i < 4998; i++) rateLimit(`ip-${i}`, 1);
  expect(rateLimit("oldest", 2)).toBeGreaterThan(0);

  rateLimit("one-too-many", 2);
  expect(rateLimit("second", 2)).toBeGreaterThan(0);
  expect(rateLimit("oldest", 2)).toBe(0);
});

it("clears expired visits but keeps newer ones", () => {
  use("early", 5, 0);
  use("late", 5, 60_000);
  expect(rateLimit("early", 600_000)).toBe(0);
  expect(rateLimit("late", 600_000)).toBe(60);
});
