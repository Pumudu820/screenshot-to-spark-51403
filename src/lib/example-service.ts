import type { ServiceJob } from "@/lib/service-progress";
import brakePhoto from "@/assets/brake-inspection.png.asset.json";
import oilPhoto from "@/assets/oil-service.png.asset.json";

export const exampleService: ServiceJob = {
  code: "WR-2048", customerName: "Alex Morgan",
  vehicle: { registration: "ABC 123", make: "Volkswagen", model: "Golf", year: "2021", color: "Silver metallic", vin: "" },
  description: "Annual service & brake inspection", note: "Please check the squeaking noise when braking.",
  dropOff: "2026-12-02T08:30:00", pickUp: "2026-12-02T16:00:00", odometer: "48320",
  currentStage: "repair", mechanic: { name: "Daniel Wilson", phone: "", email: "" }, updatedAt: "2026-12-02T10:42:00",
  tasks: [
    { id: "oil", title: "Engine oil & filter change", description: "Replace engine oil and fit a new oil filter.", status: "done", notes: [
      { id: "oil-note", text: "Old oil drained and filter replaced. Filled with manufacturer-recommended 5W-30 synthetic oil. Oil level checked and all looking good.", timestamp: "2026-12-02T09:45:00", author: "Daniel Wilson", images: [{ id: "oil-image", url: oilPhoto.url, thumbnailUrl: oilPhoto.url, caption: "Engine oil and filter replacement" }] },
    ] },
    { id: "brakes", title: "Brake inspection & service", description: "Inspect front and rear brakes, pads, and rotors.", status: "in-progress", notes: [
      { id: "brake-note", text: "Front brake pads are showing signs of wear, which explains the squeaking. Inspecting the rotors and checking the rear brakes before we proceed.", timestamp: "2026-12-02T10:42:00", author: "Daniel Wilson", images: [{ id: "brake-image", url: brakePhoto.url, thumbnailUrl: brakePhoto.url, caption: "Front brake rotor and pad inspection" }] },
    ] },
    { id: "tyres", title: "Tyre pressure & condition check", description: "Check tyre wear and adjust pressures to specification.", status: "done", notes: [
      { id: "tyre-note", text: "All four tyres are in good condition. Pressures adjusted to the manufacturer’s specification.", timestamp: "2026-12-02T09:20:00", author: "Daniel Wilson", images: [] },
    ] },
    { id: "road-test", title: "Final checks & road test", description: "A final once-over before your vehicle is ready.", status: "pending", notes: [] },
  ],
};