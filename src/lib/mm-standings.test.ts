import { test } from "node:test";
import assert from "node:assert/strict";
import { championshipRows, boxboxtoolsDriverId } from "./mm-standings";
import { emptyStatLine, applySprintResult } from "./stats-compute";
const row = (name: string, points: number) => ({ ...emptyStatLine(name, name, name, ""), points });
test("MM arrows compare standings and not qualifying position gains", () => {
  const current = championshipRows([{ ...row("A", 25), positionChange: 12 }, row("B", 43)], [row("A", 25), row("B", 18)]);
  assert.equal(current[0]?.name, "B"); assert.equal(current[0]?.positionChange, 1); assert.equal(current[1]?.positionChange, -1);
});
test("first-race MM standings have no invented comparison", () => {
  assert.equal(championshipRows([row("A", 25)], [])[0]?.positionChange, null);
});
test("MM points include sprint points without adding them twice", () => {
  const a = row("A", 25); applySprintResult(a, { position: 1, status: "FIN" }, "sprint");
  assert.equal(championshipRows([a], [])[0]?.points, a.points);
  assert.ok(a.points > 25);
});
test("public driver identifiers allow stable IDs and an unlinked null", () => {
  assert.equal(boxboxtoolsDriverId.parse(" driver_123-abc "), "driver_123-abc");
  assert.equal(boxboxtoolsDriverId.parse(null), null);
  assert.equal(boxboxtoolsDriverId.safeParse("https://example.org/id").success, false);
});
