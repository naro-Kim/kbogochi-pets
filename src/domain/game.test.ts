import { CARE, DRILLS } from "./catalog";
import { acknowledgeReceipt, applyEat, emptySnapshot, initialPet, resolveActivity, startActivity, validName } from "./game";
import type { SaveSnapshot } from "./types";

const at = (text: string) => new Date(text);
function seeded(): SaveSnapshot { const pet = initialPet("Kim"); if (!pet.ok) throw new Error("fixture failed"); return { ...emptySnapshot(), game: { pet: pet.value, activeActivity: null, completionReceipts: [] } }; }
describe("game domain", () => {
  it("normalizes valid Unicode names and rejects separator abuse", () => { expect(validName("  김-Base  ")).toBe(true); expect(validName("Kim  Ball")).toBe(false); expect(validName("\nKim")).toBe(false); });
  it("uses injected time and makes an activity ready exactly at its completion", () => { const start = at("2030-01-01T00:00:00.000Z"); const begun = startActivity(seeded(), DRILLS[0], start); expect(begun.ok).toBe(true); if (!begun.ok) return; const snapshot = { ...seeded(), game: begun.value }; expect(resolveActivity(snapshot, at("2030-01-01T00:00:29.999Z"))).toMatchObject({ ok: false, error: "activity-not-complete" }); expect(resolveActivity(snapshot, at("2030-01-01T00:00:30.000Z"))).toMatchObject({ ok: true }); });
  it("clamps once, records caps, and blocks mutations until receipt acknowledgement", () => { const snapshot = seeded(); snapshot.game.pet!.conditions.energy = 95; const begun = startActivity(snapshot, CARE.rest, at("2030-01-01T00:00:00Z")); expect(begun.ok).toBe(true); if (!begun.ok) return; const done = resolveActivity({ ...snapshot, game: begun.value }, at("2030-01-01T00:00:20Z")); expect(done.ok).toBe(true); if (!done.ok) return; expect(done.value.completionReceipts[0].outcome.cappedKeys).toContain("energy"); expect(applyEat({ ...snapshot, game: done.value })).toMatchObject({ ok: false, error: "completion-receipt-pending" }); const ack = acknowledgeReceipt({ ...snapshot, game: done.value }, done.value.completionReceipts[0].activityId, at("2030-01-01T00:00:21Z")); expect(ack.ok).toBe(true); });
});
