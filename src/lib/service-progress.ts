export const stages = ["received", "inspection", "repair", "testing", "completed"] as const;
export type Stage = (typeof stages)[number];
export type TaskStatus = "pending" | "in-progress" | "done";
export type ServiceImage = { id: string; thumbnailUrl: string; url: string; caption: string };
export type ServiceNote = { id: string; text: string; timestamp: string; author: string; images: ServiceImage[] };
export type ServiceTask = { id: string; title: string; description: string; status: TaskStatus; notes: ServiceNote[] };
export type ServiceJob = {
  code: string; customerName: string;
  vehicle: { registration: string; make: string; model: string; year: string; color: string; vin: string };
  description: string; note: string; dropOff: string; pickUp: string; odometer: string;
  currentStage: Stage; mechanic: { name: string; phone: string; email: string };
  updatedAt: string; tasks: ServiceTask[];
};
type RecordValue = Record<string, unknown>;
const record = (value: unknown): RecordValue => typeof value === "object" && value !== null ? value as RecordValue : {};
const text = (value: unknown, fallback = ""): string => typeof value === "string" || typeof value === "number" ? String(value) : fallback;
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const label = (value: unknown): string => text(record(value)["name"] || value);

export function normalizeStatus(value: unknown): TaskStatus {
  const status = text(record(value)["code"] || value).toLowerCase().trim();
  if (status === "done" || status === "completed") return "done";
  if (status === "in-progress" || status === "in progress") return "in-progress";
  return "pending";
}

export function normalizeJob(payload: unknown, code: string): ServiceJob {
  const root = record(payload);
  const job = record(root["data"] || root["job"] || root);
  if (Object.keys(job).length === 0) throw new Error("The workshop returned an empty service record.");
  const details = record(job["data"]);
  const field = (key: string) => job[key] ?? details[key];
  const vehicle = record(job["vehicle"]);
  const customer = record(job["customer"]);
  const mechanic = record(job["mechanic"]);
  const stage = text(job["currentStage"] || job["stage"]).toLowerCase();
  return {
    code: text(job["jobCode"] || job["job_code"] || job["code"] || job["reference"], code),
    customerName: [text(customer["firstName"]), text(customer["lastName"])].filter(Boolean).join(" ") || text(job["customerName"], "Unknown Customer"),
    vehicle: {
      registration: text(vehicle["vehicleNumber"] || vehicle["vehicle_number"]),
      make: label(vehicle["make"]) || text(vehicle["makeName"]),
      model: label(vehicle["model"]) || text(vehicle["modelName"]),
      year: text(vehicle["year"]), color: text(vehicle["color"]), vin: text(vehicle["vin"]),
    },
    description: text(field("jobDescription")), note: text(field("note")),
    dropOff: text(field("dropOffTime")), pickUp: text(field("pickUpTime")), odometer: text(field("odoMeter")),
    currentStage: stages.find((item) => item === stage) ?? "received",
    mechanic: { name: text(mechanic["name"], "Unassigned"), phone: text(mechanic["phone"]), email: text(mechanic["email"]) },
    updatedAt: text(job["updatedAt"] || job["lastUpdated"]),
    tasks: list(details["taskList"] || job["taskList"] || job["tasks"]).map((value, index) => {
      const task = record(value);
      return {
        id: text(task["jobTaskId"] || task["id"], `task-${index}`), title: text(task["taskDescription"], `Task ${index + 1}`),
        description: text(task["note"]), status: normalizeStatus(task["status"]),
        notes: list(task["noteList"]).map((value, noteIndex) => {
          const note = record(value); const author = record(note["user"]);
          return {
            id: text(note["id"], `note-${noteIndex}`), text: text(note["text"]), timestamp: text(note["dateTime"]),
            author: [text(author["firstName"]), text(author["lastName"])].filter(Boolean).join(" "),
            images: list(note["imageList"]).map((value, imageIndex) => {
              const image = record(value); const url = text(image["big"] || image["medium"] || image["image"] || image["small"]);
              return { id: text(image["id"], `image-${imageIndex}`), url, thumbnailUrl: text(image["small"], url), caption: text(image["caption"]) };
            }).filter((image) => Boolean(image.url)),
          };
        }),
      };
    }),
  };
}

export function trackingParams(search: string) {
  const params = new URLSearchParams(search);
  return { code: (params.get("code") || "").trim(), tenant: (params.get("account") || params.get("tenant") || "").trim() };
}

const retryStatuses = new Set([408, 425, 429, 500, 502, 503, 504]);
export async function fetchServiceJob(code: string, tenant: string, signal?: AbortSignal): Promise<ServiceJob> {
  if (!code) throw new Error("Missing required URL parameter (code)");
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(`https://mainapi.workroo.com/api/v0.1/jobs/noAuth/${encodeURIComponent(code)}`, {
      cache: "no-store", headers: { accept: "application/json", ...(tenant ? { "x-tenant": tenant } : {}) },
      ...(signal ? { signal } : {}),
    });
    if (response.ok) return normalizeJob(await response.json(), code);
    if (attempt === 0 && retryStatuses.has(response.status)) {
      await new Promise((resolve) => setTimeout(resolve, 500)); continue;
    }
    throw new Error(response.status === 404 ? "This service link could not be found. Please check the link sent by your workshop." : `Your service details are unavailable right now (${response.status}). Please try again.`);
  }
  throw new Error("Unable to load service details.");
}