import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screen = fs.readFileSync(path.join(root, "app/request/[id].tsx"), "utf8");

assert.ok(screen.includes('action: "create", request_id: id'), "accepted trip must create a secure live-share link");
assert.ok(screen.includes('action: "revoke", request_id: id'), "trip owner must be able to revoke the live-share link");
assert.ok(screen.includes("مشاركة الموقع الحي"), "security menu must expose live trip sharing");
assert.ok(screen.includes("إلغاء رابط المشاركة الحية"), "security menu must expose revoke");
assert.ok(screen.includes("Share.share"), "generated link must be shared through the native share sheet");
assert.ok(screen.includes("ينتهي الرابط تلقائياً بعد 6 ساعات"), "share expiry must be communicated to the user");

console.log("Secure live-trip sharing controls: passed");
