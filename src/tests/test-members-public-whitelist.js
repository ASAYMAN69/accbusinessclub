"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

// Stub the repository before requiring the service so no DB/S3 calls are made.
const repo = require("../db/repositories/members.repo");
let rows = [];
repo.list = async () => rows;

const service = require("../endpoints/members/members.service");

function makeRow(overrides) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Test Member",
    role: "President",
    panel: "executive",
    year: "2025",
    image: "members/test.webp",
    sort_order: 1,
    quote: "",
    achievements: ["Won something"],
    facebook: "https://facebook.com/test",
    instagram: "@test",
    linkedin_url: "https://linkedin.com/in/test",
    whatsapp: "+8801555555555",
    phone_number: "+8801555555555",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

test("public list includes quote when non-empty", async () => {
  rows = [makeRow({ quote: "A real member quote." })];
  const res = await service.list({});
  assert.equal(res.status, 200);
  assert.equal(res.members.length, 1);
  assert.equal(res.members[0].quote, "A real member quote.");
});

test("public list omits quote when null/empty", async () => {
  rows = [makeRow({ quote: "" }), makeRow({ quote: null })];
  const res = await service.list({});
  assert.equal(res.members.length, 2);
  assert.equal("quote" in res.members[0], false);
  assert.equal("quote" in res.members[1], false);
});

test("public list stays a minimal card whitelist (no id/timestamps/phone/achievements/socials)", async () => {
  rows = [makeRow({ quote: "Quoted" })];
  const res = await service.list({});
  const m = res.members[0];
  assert.deepEqual(
    Object.keys(m).sort(),
    ["image", "name", "panel", "quote", "role", "sort_order", "year"].sort()
  );
  for (const forbidden of [
    "id",
    "created_at",
    "updated_at",
    "phone_number",
    "achievements",
    "facebook",
    "instagram",
    "linkedin_url",
    "whatsapp",
  ]) {
    assert.equal(forbidden in m, false, `${forbidden} should not be public`);
  }
});

test("listFull keeps the full record including quote (unchanged)", async () => {
  rows = [makeRow({ quote: "Full quote" })];
  const res = await service.listFull({});
  assert.equal(res.status, 200);
  const m = res.members[0];
  assert.equal(m.quote, "Full quote");
  assert.ok(m.id);
  assert.ok(m.achievements);
  assert.ok(m.phone_number);
});