import { describe, expect, it, mock } from "bun:test";
import { mergeRequestSnapshot, runRequestLoader } from "./request-loader-safety.ts";

describe("runRequestLoader", () => {
  it("runs the loader and always finishes on success", async () => {
    const task = mock(async () => undefined);
    const onError = mock((_error) => undefined);
    const onFinally = mock(() => undefined);
    await runRequestLoader(task, onError, onFinally);
    expect(task).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(onFinally).toHaveBeenCalledTimes(1);
  });
  it("contains asynchronous failures and always finishes", async () => {
    const failure = new Error("temporary Supabase network failure");
    const task = mock(async () => { throw failure; });
    const onError = mock((_error) => undefined);
    const onFinally = mock(() => undefined);
    await runRequestLoader(task, onError, onFinally);
    expect(onError).toHaveBeenCalledWith(failure);
    expect(onFinally).toHaveBeenCalledTimes(1);
  });
});

describe("mergeRequestSnapshot", () => {
  it("ignores stale earlier states for the same request", () => {
    const current = { id: "r1", status: "accepted", provider_id: "worker-1" };
    expect(mergeRequestSnapshot(current, { id: "r1", status: "searching", provider_id: null })).toBe(current);
  });
  it("keeps different request IDs isolated", () => {
    const next = { id: "r2", status: "searching" };
    expect(mergeRequestSnapshot({ id: "r1", status: "accepted" }, next)).toBe(next);
  });
  it("preserves active and terminal states but allows forward transitions", () => {
    const active = { id: "r1", status: "in_progress" };
    const completed = { id: "r2", status: "completed" };
    expect(mergeRequestSnapshot(active, { id: "r1", status: "accepted" })).toBe(active);
    expect(mergeRequestSnapshot(completed, { id: "r2", status: "searching" })).toBe(completed);
    expect(mergeRequestSnapshot({ id: "r3", status: "accepted" }, { id: "r3", status: "completed" })?.status).toBe("completed");
  });
  it("keeps the provider assignment if a same-state refresh omits it", () => {
    expect(mergeRequestSnapshot({ id: "r1", status: "accepted", provider_id: "worker-1" }, { id: "r1", status: "accepted", provider_id: null })?.provider_id).toBe("worker-1");
  });
});
