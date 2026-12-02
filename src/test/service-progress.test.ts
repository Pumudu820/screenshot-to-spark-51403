import { describe, expect, it, vi, afterEach } from "vitest";
import { fetchServiceJob, normalizeJob, normalizeStatus, stages, trackingParams } from "@/lib/service-progress";

afterEach(() => vi.unstubAllGlobals());
describe("Service progress rules", () => {
  it("preserves the five workshop stages", () => {
    expect(stages).toEqual(["received", "inspection", "repair", "testing", "completed"]);
  });
  it("keeps pending tasks pending even when they contain images", () => {
    const job = normalizeJob({ taskList: [{ status: { code: "pending" }, noteList: [{ imageList: [{ small: "small.jpg", big: "big.jpg" }] }] }] }, "A1");
    expect(job.tasks[0]?.status).toBe("pending");
    expect(job.tasks[0]?.notes[0]?.images[0]?.url).toBe("big.jpg");
  });
  it("supports both account and tenant links", () => {
    expect(trackingParams("?code=JOB-123&account=workshop-a")).toEqual({ code: "JOB-123", tenant: "workshop-a" });
    expect(trackingParams("?code=JOB-123&tenant=workshop-b")).toEqual({ code: "JOB-123", tenant: "workshop-b" });
  });
  it("normalizes legacy task status labels", () => {
    expect(normalizeStatus("in progress")).toBe("in-progress");
    expect(normalizeStatus("completed")).toBe("done");
  });
  it("sends the job code and tenant to the existing API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: "A/B", currentStage: "repair" }) });
    vi.stubGlobal("fetch", fetchMock);
    expect((await fetchServiceJob("A/B", "workshop-a")).currentStage).toBe("repair");
    expect(fetchMock).toHaveBeenCalledWith("https://mainapi.workroo.com/api/v0.1/jobs/noAuth/A%2FB", expect.objectContaining({ headers: { accept: "application/json", "x-tenant": "workshop-a" } }));
  });
});