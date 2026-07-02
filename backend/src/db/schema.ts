import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const devicePlatformEnum = pgEnum("device_platform", ["appletv", "ios", "roku", "firetv"]);
export const photoStatusEnum = pgEnum("photo_status", ["pending", "processed", "failed"]);
export const artSourceProviderEnum = pgEnum("art_source_provider", [
  "met",
  "aic",
  "smithsonian",
  "rijksmuseum",
  "unsplash",
]);
export const matteWidthEnum = pgEnum("matte_width", ["none", "thin", "medium", "wide"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "expired",
  "grace_period",
  "revoked",
]);
export const adminRoleEnum = pgEnum("admin_role", ["support", "curator", "superadmin"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  appleOriginalTransactionId: text("apple_original_transaction_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const devices = pgTable("devices", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  platform: devicePlatformEnum("platform").notNull(),
  pairingCode: text("pairing_code").unique(),
  pairingExpiresAt: timestamp("pairing_expires_at", { withTimezone: true }),
  pushToken: text("push_token"),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  storageKey: text("storage_key").notNull(),
  thumbnailKey: text("thumbnail_key"),
  width: integer("width"),
  height: integer("height"),
  uploadedFromDeviceId: uuid("uploaded_from_device_id").references(() => devices.id),
  status: photoStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const artworkCacheEntries = pgTable(
  "artwork_cache_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceProvider: artSourceProviderEnum("source_provider").notNull(),
    sourceId: text("source_id").notNull(),
    storageKey: text("storage_key"),
    title: text("title"),
    artist: text("artist"),
    attributionText: text("attribution_text"),
    licenseUrl: text("license_url"),
    sourceUrl: text("source_url"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
    lastValidatedAt: timestamp("last_validated_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("artwork_cache_provider_source_idx").on(table.sourceProvider, table.sourceId)],
);

export const frameConfigs = pgTable("frame_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  deviceId: uuid("device_id").references(() => devices.id),
  frameStyle: text("frame_style").notNull(),
  frameColor: text("frame_color").notNull(),
  matteEnabled: boolean("matte_enabled").notNull().default(true),
  matteColor: text("matte_color").notNull().default("#FFFFFF"),
  matteWidth: matteWidthEnum("matte_width").notNull().default("medium"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: adminRoleEnum("role").notNull().default("support"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const presets = pgTable("presets", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description"),
  coverImageKey: text("cover_image_key"),
  frameConfigId: uuid("frame_config_id")
    .notNull()
    .references(() => frameConfigs.id),
  isPublished: boolean("is_published").notNull().default(false),
  createdByAdminId: uuid("created_by_admin_id").references(() => adminUsers.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const presetItems = pgTable("preset_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  presetId: uuid("preset_id")
    .notNull()
    .references(() => presets.id, { onDelete: "cascade" }),
  artworkCacheEntryId: uuid("artwork_cache_entry_id").references(() => artworkCacheEntries.id),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const slideshowConfigs = pgTable("slideshow_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  deviceId: uuid("device_id").references(() => devices.id),
  name: text("name").notNull().default("Default"),
  imageSourceRefs: jsonb("image_source_refs").notNull(),
  intervalSeconds: integer("interval_seconds").notNull().default(300),
  transitionStyle: text("transition_style").notNull().default("crossfade"),
  shuffleEnabled: boolean("shuffle_enabled").notNull().default(false),
  brightnessLevel: integer("brightness_level").notNull().default(70),
  colorTempKelvin: integer("color_temp_kelvin").notNull().default(4000),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  appleOriginalTransactionId: text("apple_original_transaction_id").notNull().unique(),
  productId: text("product_id").notNull(),
  status: subscriptionStatusEnum("status").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  autoRenewStatus: boolean("auto_renew_status").notNull().default(true),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).notNull().defaultNow(),
  environment: text("environment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminUserId: uuid("admin_user_id")
    .notNull()
    .references(() => adminUsers.id),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
