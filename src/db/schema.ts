import {
  pgTable, serial, text, timestamp, integer, jsonb, doublePrecision, boolean,
} from "drizzle-orm/pg-core";

export const findings = pgTable("findings", {
  id: serial("id").primaryKey(), slug: text("slug").notNull().unique(),
  title: text("title").notNull(), category: text("category").notNull(),
  summary: text("summary").notNull(), detail: text("detail").notNull().default(""),
  sourceLabel: text("source_label"), sourceUrl: text("source_url"),
  confidence: text("confidence").notNull().default("مرجح"),
  sortOrder: integer("sort_order").notNull().default(0),
});
export const artifacts = pgTable("artifacts", {
  id: serial("id").primaryKey(), slug: text("slug").notNull().unique(),
  title: text("title").notNull(), kind: text("kind").notNull(), path: text("path").notNull(),
  language: text("language").notNull().default("text"), code: text("code").notNull(),
  notes: text("notes").notNull().default(""), sortOrder: integer("sort_order").notNull().default(0),
});
export const roadmapItems = pgTable("roadmap_items", {
  id: serial("id").primaryKey(), phase: integer("phase").notNull(),
  phaseTitle: text("phase_title").notNull(), title: text("title").notNull(),
  status: text("status").notNull().default("todo"), note: text("note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
});
export const testResults = pgTable("test_results", {
  id: serial("id").primaryKey(), command: text("command").notNull(), scope: text("scope").notNull(),
  result: text("result").notNull(), note: text("note").notNull().default(""),
  ranAt: timestamp("ran_at", { withTimezone: true }).defaultNow(),
});
export const simEvents = pgTable("sim_events", {
  id: serial("id").primaryKey(), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  keyType: text("key_type").notNull(), facade: text("facade").notNull(),
  systemState: jsonb("system_state").$type<Record<string, string>>(),
});

/** جهة موثوقة؛ عنوان HTTPS اختياري ويُستخدم فعلياً عند الإرسال. */
export const rescueContacts = pgTable("rescue_contacts", {
  id: serial("id").primaryKey(), name: text("name").notNull(),
  phone: text("phone"), endpointUrl: text("endpoint_url"),
  trustLevel: integer("trust_level").notNull().default(1),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rescueIncidents = pgTable("rescue_incidents", {
  id: text("id").primaryKey(), status: text("status").notNull().default("active"),
  trigger: text("trigger").notNull(), createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  lastLat: doublePrecision("last_lat"), lastLon: doublePrecision("last_lon"),
  accuracyMeters: doublePrecision("accuracy_meters"), locationSource: text("location_source"),
  locationTime: timestamp("location_time", { withTimezone: true }),
  riskScore: integer("risk_score"), riskLevel: text("risk_level"),
  riskConfidence: doublePrecision("risk_confidence"), note: text("note"),
});

export const rescueLocations = pgTable("rescue_locations", {
  id: serial("id").primaryKey(), incidentId: text("incident_id"),
  latitude: doublePrecision("latitude").notNull(), longitude: doublePrecision("longitude").notNull(),
  accuracyMeters: doublePrecision("accuracy_meters").notNull(), source: text("source").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rescueMessages = pgTable("rescue_messages", {
  id: text("id").primaryKey(), incidentId: text("incident_id").notNull(),
  contactId: integer("contact_id"), transport: text("transport").notNull(),
  payload: text("payload").notNull(), signature: text("signature").notNull(), nonce: text("nonce").notNull(),
  status: text("status").notNull().default("queued"), attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }), acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
  lastError: text("last_error"),
});

export const rescueEvidence = pgTable("rescue_evidence", {
  id: text("id").primaryKey(), incidentId: text("incident_id").notNull(),
  fileName: text("file_name").notNull(), mimeType: text("mime_type").notNull(),
  iv: text("iv").notNull(), ciphertext: text("ciphertext").notNull(),
  plaintextSha256: text("plaintext_sha256").notNull(), previousHash: text("previous_hash").notNull(),
  chainHash: text("chain_hash").notNull(), byteLength: integer("byte_length").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rescueAudit = pgTable("rescue_audit", {
  id: serial("id").primaryKey(), incidentId: text("incident_id"),
  action: text("action").notNull(), detail: text("detail").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Finding = typeof findings.$inferSelect;
export type Artifact = typeof artifacts.$inferSelect;
export type RoadmapItem = typeof roadmapItems.$inferSelect;
export type TestResult = typeof testResults.$inferSelect;
export type SimEvent = typeof simEvents.$inferSelect;
export type RescueContact = typeof rescueContacts.$inferSelect;
export type RescueIncident = typeof rescueIncidents.$inferSelect;
export type RescueLocation = typeof rescueLocations.$inferSelect;
export type RescueMessage = typeof rescueMessages.$inferSelect;
export type RescueEvidence = typeof rescueEvidence.$inferSelect;
export type RescueAudit = typeof rescueAudit.$inferSelect;
