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

test("public list includes socials when non-empty", async () => {
  rows = [makeRow({
    quote: "Quoted",
    facebook: "https://facebook.com/test",
    instagram: "@test",
    linkedin_url: "https://linkedin.com/in/test",
    whatsapp: "+8801555555555",
  })];
  const res = await service.list({});
  assert.equal(res.status, 200);
  const m = res.members[0];
  assert.equal(m.facebook, "https://facebook.com/test");
  assert.equal(m.instagram, "@test");
  assert.equal(m.linkedin_url, "https://linkedin.com/in/test");
  assert.equal(m.whatsapp, "+8801555555555");
  assert.equal(m.quote, "Quoted");
});

test("public list omits socials and quote when null/empty", async () => {
  rows = [makeRow({ quote: "", facebook: "", instagram: "", linkedin_url: "", whatsapp: "" })];
  const res = await service.list({});
  const m = res.members[0];
  for (const key of ["quote", "facebook", "instagram", "linkedin_url", "whatsapp"]) {
    assert.equal(key in m, false, `${key} should be omitted when empty`);
  }
});

test("public list stays a minimal card whitelist (no id/timestamps/phone/achievements)", async () => {
  rows = [makeRow({ quote: "Quoted", facebook: "https://facebook.com/test", instagram: "@test", linkedin_url: "https://linkedin.com/in/test", whatsapp: "+8801555555555" })];
  const res = await service.list({});
  const m = res.members[0];
  assert.deepEqual(
    Object.keys(m).sort(),
    ["facebook", "image", "instagram", "linkedin_url", "name", "panel", "quote", "role", "sort_order", "whatsapp", "year"].sort()
  );
  for (const forbidden of [
    "id",
    "created_at",
    "updated_at",
    "phone_number",
    "achievements",
  ]) {
    assert.equal(forbidden in m, false, `${forbidden} should not be public`);
  }
});

test("listFull keeps the full record including quote/socials (unchanged)", async () => {
  rows = [makeRow({ quote: "Full quote", facebook: "https://facebook.com/test", whatsapp: "+8801555555555" })];
  const res = await service.listFull({});
  assert.equal(res.status, 200);
  const m = res.members[0];
  assert.equal(m.quote, "Full quote");
  assert.equal(m.facebook, "https://facebook.com/test");
  assert.equal(m.whatsapp, "+8801555555555");
  assert.ok(m.id);
  assert.ok(m.achievements);
  assert.ok(m.phone_number);
});