import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  decode,
  encode,
  isValidTime,
  sortByTime,
  validateCastMember,
  validateScene,
  validateSheet,
} from "../sheet.js";

describe("sortByTime", () => {
  it("sorts scenes by time earliest first without mutating input", () => {
    const scenes = [
      { number: "12A", description: "Kitchen argument", time: "14:30" },
      { number: "1", description: "Morning coffee", time: "07:15" },
      { number: "4", description: "Street walk", time: "09:00" },
    ];
    const sorted = sortByTime(scenes, "time");

    assert.deepEqual(
      sorted.map((s) => s.number),
      ["1", "4", "12A"]
    );
    assert.deepEqual(
      scenes.map((s) => s.number),
      ["12A", "1", "4"]
    );
  });

  it("sorts cast by callTime earliest first", () => {
    const cast = [
      { name: "Meera", character: "Doctor", callTime: "11:00" },
      { name: "Arjun", character: "Lead", callTime: "06:30" },
      { name: "Kiran", character: "Driver", callTime: "08:45" },
    ];
    const sorted = sortByTime(cast, "callTime");

    assert.deepEqual(
      sorted.map((c) => c.name),
      ["Arjun", "Kiran", "Meera"]
    );
  });
});

describe("validation", () => {
  it("accepts valid 24-hour times and rejects invalid ones", () => {
    assert.equal(isValidTime("00:00"), true);
    assert.equal(isValidTime("23:59"), true);
    assert.equal(isValidTime("24:00"), false);
    assert.equal(isValidTime("9:00"), false);
    assert.equal(isValidTime("12:60"), false);
  });

  it("validates a complete call sheet", () => {
    const sheet = {
      v: 1,
      date: "2026-12-20",
      location: "Fort Kochi",
      generalCall: "06:30",
      scenes: [{ number: "12A", description: "Harbour walk", time: "08:00" }],
      cast: [{ name: "Anjali", character: "Maya", callTime: "07:00" }],
    };

    assert.deepEqual(validateSheet(sheet), { valid: true, errors: [] });
  });

  it("rejects missing required fields on sheet, scene, and cast", () => {
    const badSheet = validateSheet({
      v: 1,
      date: "",
      location: "   ",
      generalCall: "99:99",
      scenes: [{ number: "", description: "", time: "bad" }],
      cast: [{ name: "", character: "", callTime: "" }],
    });

    assert.equal(badSheet.valid, false);
    assert.ok(badSheet.errors.length >= 5);
    assert.equal(validateScene({ number: "1", description: "", time: "09:00" }).valid, false);
    assert.equal(validateCastMember({ name: "A", character: "B", callTime: "" }).valid, false);
  });

  it("rejects unsupported versions or non-objects", () => {
    assert.equal(validateSheet(null).valid, false);
    assert.equal(validateSheet({ v: 2 }).valid, false);
  });
});

describe("encode and decode", () => {
  it("round-trips a call sheet including Malayalam text", () => {
    const sheet = {
      v: 1,
      date: "2026-12-20",
      location: "ഫോർട്ട് കൊച്ചി (Fort Kochi)",
      generalCall: "06:00",
      scenes: [{ number: "3B", description: "ചായക്കട സംഭാഷണം", time: "07:30" }],
      cast: [{ name: "മീര", character: "അമ്മ", callTime: "06:30" }],
    };

    const encoded = encode(sheet);
    const decoded = decode(encoded);

    assert.equal(typeof encoded, "string");
    assert.equal(encoded.includes("+"), false);
    assert.equal(encoded.includes("/"), false);
    assert.equal(encoded.includes("="), false);
    assert.deepEqual(decoded, sheet);
  });

  it("returns null for broken, empty, or malformed links", () => {
    assert.equal(decode(""), null);
    assert.equal(decode("%%%not-base64%%%"), null);
    assert.equal(decode("YWJj"), null); // valid base64 ("abc"), invalid JSON
    assert.equal(decode(null), null);
  });
});
