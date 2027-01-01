import { describe, expect, it } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import api from "./api";

const timeoutFor = async (data: unknown) => {
  let seen: number | undefined;
  await api.post("/x", data, {
    adapter: async (config: InternalAxiosRequestConfig) => {
      seen = config.timeout;
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  return seen;
};

describe("api timeout", () => {
  it("is disabled for file uploads only", async () => {
    expect(await timeoutFor(new FormData())).toBe(0);
    expect(await timeoutFor({ a: 1 })).toBe(30000);
  });
});
