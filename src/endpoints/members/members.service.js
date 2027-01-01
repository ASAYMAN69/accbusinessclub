const repo = require("../../db/repositories/members.repo");
const s3 = require("../../storage/s3");
const { validateMemberWrite } = require("./members.validator");
const { omitEmpty } = require("./omit-empty");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function e400(errors) { return { status: 400, errors }; }
function e404() { return { status: 404 }; }

async function create(body) {
  const v = validateMemberWrite(body, { partial: false });
  if (!v.ok) return e400(v.errors);
  const member = await repo.insert(v.value);
  return { status: 201, member };
}

async function update(id, body) {
  if (!UUID_RE.test(String(id))) return e404();
  const v = validateMemberWrite(body, { partial: true });
  if (!v.ok) return e400(v.errors);
  const existing = await repo.getById(id);
  if (!existing) return e404();
  const merged = { ...existing, ...v.value };
  if (merged.panel === "alumni" && !merged.year) {
    return e400([{ field: "year", err: "Graduation year is required for alumni." }]);
  }
  if (v.value.image !== undefined && existing.image && existing.image !== v.value.image) {
    await s3.removeImage(existing.image);
  }
  await repo.update(id, v.value);
  return { status: 200 };
}

async function remove(id) {
  if (!UUID_RE.test(String(id))) return e404();
  const existing = await repo.getById(id);
  if (!existing) return e404();
  await s3.removeImage(existing.image);
  await repo.remove(id);
  return { status: 204 };
}

async function setImage(id, file) {
  if (!UUID_RE.test(String(id))) return e404();
  if (!file) {
    return e400([{ field: "image", err: "Upload a webp/jpeg/png file (≤5 MB) as multipart form field 'image'." }]);
  }
  if (!s3.EXT[file.mimetype]) {
    return e400([{ field: "image", err: "Only webp, jpeg and png images are accepted." }]);
  }
  const existing = await repo.getById(id);
  if (!existing) return e404();
  const key = await s3.putImage(file.buffer, file.mimetype);
  try {
    await repo.update(id, { image: key });
  } catch (e) {
    await s3.removeImage(key);
    throw e;
  }
  await s3.removeImage(existing.image);
  return { status: 200, image: key };
}

const PANELS = new Set(["executive", "teacher", "advisor", "alumni"]);

// Public card payload: hard whitelist (no id/timestamps/phone/achievements)
const CARD_FIELDS = ["name", "role", "panel", "year", "image", "sort_order", "quote", "facebook", "instagram", "linkedin_url", "whatsapp"];

function toCardMember(row) {
  const out = {};
  for (const k of CARD_FIELDS) {
    const v = row[k];
    if (v === undefined || v === null) continue;
    out[k] = v;
  }
  return out;
}

async function loadMembers(query) {
  const { panel, year, limit } = query;
  if (panel && !PANELS.has(panel)) {
    return e400([{ field: "panel", err: "Panel must be executive, teacher, advisor or alumni." }]);
  }
  if (year) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      return e400([{ field: "year", err: "Year must be a whole number between 2000 and 2100." }]);
    }
  }
  return repo.list({ panel, year, limit });
}

async function list(query = {}) {
  const result = await loadMembers(query);
  if (!Array.isArray(result)) return result; // error response
  // Public card response: hard whitelist + omit-empty on top
  return { status: 200, members: result.map((m) => omitEmpty(toCardMember(m))) };
}

// Admin-only full-record read (separate protected path; never exposed publicly)
async function listFull(query = {}) {
  const result = await loadMembers(query);
  if (!Array.isArray(result)) return result;
  return { status: 200, members: result };
}

module.exports = { list, listFull, create, update, remove, setImage };
