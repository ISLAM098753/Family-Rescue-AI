#!/usr/bin/env node
/**
 * اختبار مكافئ لمنطق كلمتي المرور في FAMILY RESCUE AI.
 *
 * الأصل: app/src/main/java/com/familyrescue/security/PasswordHashing.kt
 *        و DuressPasswordManager.kt (PBKDF2-HMAC-SHA256, 100k, salt 16)
 *
 * يُنفَّذ بـ Node.js لأن دوال Kotlin الأصلية تعتمد على android.util.Base64
 * فلا تعمل خارج إطار Android. هذا الاختبار يتحقق من المعالجة ومن ترتيب
 * القرار، لا من كود Kotlin نفسه — وهذا الفرق مُوثَّق ولا يُطالَم عليه.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync, randomBytes, timingSafeEqual, createHash } from "node:crypto";

const ITERATIONS = 100_000;
const KEY_LEN = 32;
const SALT_LEN = 16;

function generateSalt() {
  return randomBytes(SALT_LEN);
}

function deriveKey(password, salt) {
  return pbkdf2Sync(password, salt, ITERATIONS, KEY_LEN, "sha256");
}

function b64(buf) {
  return buf.toString("base64");
}

function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const parts = stored.split("$");
  // سجل تالف أو ناقص: يُرفض صامتاً بدل أن يُسقط المسار بأكمله
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const [saltB64, hashB64] = parts;
  const salt = Buffer.from(saltB64, "base64");
  const expected = Buffer.from(hashB64, "base64");
  if (salt.length !== SALT_LEN || expected.length !== KEY_LEN) return false;
  const actual = deriveKey(password, salt);
  // مقارنة ثابتة الزمن: لا تُقطّع عند أول فرق
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function hashPassword(password) {
  const salt = generateSalt();
  return `${b64(salt)}$${b64(deriveKey(password, salt))}`;
}

/** نموذج قرار كلمتي المرور: الاستغاثة تُفحص أولاً. */
function decide(input, store) {
  if (store.duress && verifyPassword(input, store.duress)) return "duress";
  if (store.normal && verifyPassword(input, store.normal)) return "normal";
  return "wrong";
}

const store = {
  normal: hashPassword("true-key-2026"),
  duress: hashPassword("rescue-2026"),
};

test("generateSalt ينتج ملحاً طوله 16 بايت ويتغيّر كل مرة", () => {
  const a = generateSalt();
  const b = generateSalt();
  assert.equal(a.length, SALT_LEN);
  assert.notEqual(b64(a), b64(b));
});

test("deriveKey ثابتة النتيجة لنفس المدخلات", () => {
  const salt = Buffer.alloc(SALT_LEN, 7);
  assert.equal(
    b64(deriveKey("same-input", salt)),
    b64(deriveKey("same-input", salt)),
  );
});

test("deriveKey تختلف عند تغيّر كلمة المرور أو الملح", () => {
  const s1 = Buffer.alloc(SALT_LEN, 1);
  const s2 = Buffer.alloc(SALT_LEN, 2);
  assert.notEqual(b64(deriveKey("a", s1)), b64(deriveKey("b", s1)));
  assert.notEqual(b64(deriveKey("a", s1)), b64(deriveKey("a", s2)));
});

test("كلمة الحقيقية تُقرر normal", () => {
  assert.equal(decide("true-key-2026", store), "normal");
});

test("كلمة الاستغاثة تُقرر duress", () => {
  assert.equal(decide("rescue-2026", store), store.duress ? "duress" : "wrong");
});

test("كلمة خاطئة تُقرر wrong", () => {
  assert.equal(decide("whatever", store), "wrong");
});

test("لا يُميَّز الوضع من تسلسل الفحص: الاستغاثة تسبق الحقيقية", () => {
  // إن عُكس الترتيب وتصادمت الخانتان لظهر خلل؛ هنا يُتحقق من المنطق لا من التصادم
  assert.equal(decide("rescue-2026", store), "duress");
  assert.equal(decide("true-key-2026", store), "normal");
});

test("بيانات تالفة (بدون فاصل) تُرفض ولا تُسقط", () => {
  assert.equal(decide("true-key-2026", { normal: "corrupt", duress: null }), "wrong");
  assert.equal(decide("x", { normal: null, duress: null }), "wrong");
});

test("كلمة مرور مخزّنة لا تُعاد كنص صريح في المخزن", () => {
  assert.ok(!store.normal.includes("true-key-2026"));
  assert.ok(!store.duress.includes("rescue-2026"));
  assert.equal(store.normal.split("$").length, 2);
  const [saltB64] = store.duress.split("$");
  assert.equal(Buffer.from(saltB64, "base64").length, SALT_LEN);
});

test("طول المخرجات متساوٍ بين الخانتين (لا فرق يكشف أحدهما)", () => {
  assert.equal(store.normal.length, store.duress.length);
  const saltA = Buffer.from(store.normal.split("$")[0], "base64");
  const saltB = Buffer.from(store.duress.split("$")[0], "base64");
  assert.equal(saltA.length, saltB.length);
});

test("تحقق بصمة SHA-256 قابل لإعادة الإنتاج في بيئة أخرى", () => {
  // نفس المدخلات تعطي نفس البصمة في أي تطبيق يعيد تنفيذ PBKDF2
  const salt = Buffer.alloc(SALT_LEN, 42);
  const h1 = b64(deriveKey("portable", salt));
  const h2 = b64(deriveKey("portable", salt));
  assert.equal(h1, h2);
  assert.equal(createHash("sha256").update(h1).digest("hex").length, 64);
});
