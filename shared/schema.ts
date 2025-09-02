import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Security alerts table
export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  severity: varchar("severity", { enum: ["high", "medium", "low", "info"] }).notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sourceIp: varchar("source_ip"),
  destinationIp: varchar("destination_ip"),
  destinationPort: integer("destination_port"),
  rule: text("rule"),
  ruleId: varchar("rule_id"),
  isResolved: boolean("is_resolved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Honeypot interactions table
export const honeypotInteractions = pgTable("honeypot_interactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  service: varchar("service").notNull(),
  sourceIp: varchar("source_ip").notNull(),
  sourcePort: integer("source_port"),
  destinationPort: integer("destination_port"),
  protocol: varchar("protocol"),
  details: text("details"),
  geoLocation: jsonb("geo_location"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Network traffic logs table
export const networkTraffic = pgTable("network_traffic", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceIp: varchar("source_ip").notNull(),
  destinationIp: varchar("destination_ip").notNull(),
  sourcePort: integer("source_port"),
  destinationPort: integer("destination_port"),
  protocol: varchar("protocol"),
  bytes: integer("bytes"),
  packets: integer("packets"),
  action: varchar("action", { enum: ["allowed", "blocked", "dropped"] }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Suricata rules table
export const suricataRules = pgTable("suricata_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sid: integer("sid").unique().notNull(),
  name: text("name").notNull(),
  signature: text("signature").notNull(),
  category: varchar("category"),
  isEnabled: boolean("is_enabled").default(true),
  isCustom: boolean("is_custom").default(false),
  matches: integer("matches").default(0),
  lastModified: timestamp("last_modified").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// System metrics table
export const systemMetrics = pgTable("system_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cpuUsage: integer("cpu_usage"),
  memoryUsage: integer("memory_usage"),
  networkIo: integer("network_io"),
  packetProcessingRate: integer("packet_processing_rate"),
  ruleProcessingLoad: integer("rule_processing_load"),
  detectionAccuracy: integer("detection_accuracy"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export const insertHoneypotInteractionSchema = createInsertSchema(honeypotInteractions).omit({
  id: true,
  createdAt: true,
});

export const insertNetworkTrafficSchema = createInsertSchema(networkTraffic).omit({
  id: true,
  createdAt: true,
});

export const insertSuricataRuleSchema = createInsertSchema(suricataRules).omit({
  id: true,
  createdAt: true,
  lastModified: true,
});

export const insertSystemMetricsSchema = createInsertSchema(systemMetrics).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type HoneypotInteraction = typeof honeypotInteractions.$inferSelect;
export type InsertHoneypotInteraction = z.infer<typeof insertHoneypotInteractionSchema>;
export type NetworkTraffic = typeof networkTraffic.$inferSelect;
export type InsertNetworkTraffic = z.infer<typeof insertNetworkTrafficSchema>;
export type SuricataRule = typeof suricataRules.$inferSelect;
export type InsertSuricataRule = z.infer<typeof insertSuricataRuleSchema>;
export type SystemMetrics = typeof systemMetrics.$inferSelect;
export type InsertSystemMetrics = z.infer<typeof insertSystemMetricsSchema>;
