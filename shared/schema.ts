import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  decimal,
  serial,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// ============================================================================
// SESSION & USER TABLES (Required for Replit Auth)
// ============================================================================

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  
  // Subscription & Stripe
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionTier: varchar("subscription_tier").default("free"), // free, pro, trader
  subscriptionStatus: varchar("subscription_status").default("inactive"), // active, inactive, canceled
  
  // Preferences
  theme: varchar("theme").default("light"), // light, dark
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// ============================================================================
// BROKERAGE PROFILE
// ============================================================================

export const brokerageProfiles = pgTable("brokerage_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  mode: varchar("mode").notNull().default("PAPER"), // PAPER or LIVE
  alpacaAccountId: varchar("alpaca_account_id"),
  kycStatus: varchar("kyc_status").default("pending"), // pending, approved, rejected
  acceptedDisclaimers: jsonb("accepted_disclaimers").default([]),
  pdtFlag: boolean("pdt_flag").default(false), // Pattern Day Trader flag
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const brokerageProfileRelations = relations(brokerageProfiles, ({ one }) => ({
  user: one(users, {
    fields: [brokerageProfiles.userId],
    references: [users.id],
  }),
}));

export type BrokerageProfile = typeof brokerageProfiles.$inferSelect;
export type InsertBrokerageProfile = typeof brokerageProfiles.$inferInsert;

// ============================================================================
// POSITIONS
// ============================================================================

export const positions = pgTable("positions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  symbol: varchar("symbol").notNull(),
  qty: decimal("qty", { precision: 10, scale: 4 }).notNull(),
  avgPrice: decimal("avg_price", { precision: 10, scale: 2 }).notNull(),
  side: varchar("side").notNull(), // long or short
  
  // Current market data (cached)
  lastPrice: decimal("last_price", { precision: 10, scale: 2 }),
  marketValue: decimal("market_value", { precision: 12, scale: 2 }),
  unrealizedPl: decimal("unrealized_pl", { precision: 12, scale: 2 }),
  unrealizedPlPc: decimal("unrealized_pl_pc", { precision: 6, scale: 2 }),
  
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const positionRelations = relations(positions, ({ one }) => ({
  user: one(users, {
    fields: [positions.userId],
    references: [users.id],
  }),
}));

export type Position = typeof positions.$inferSelect;
export type InsertPosition = typeof positions.$inferInsert;

// ============================================================================
// ORDERS
// ============================================================================

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  clientOrderId: varchar("client_order_id").unique().notNull(),
  alpacaOrderId: varchar("alpaca_order_id").unique(),
  
  symbol: varchar("symbol").notNull(),
  side: varchar("side").notNull(), // buy or sell
  type: varchar("type").notNull(), // market, limit, stop, stop_limit, trailing_stop
  timeInForce: varchar("time_in_force").notNull().default("day"), // day, gtc, ioc, fok
  
  qty: decimal("qty", { precision: 10, scale: 4 }),
  notional: decimal("notional", { precision: 12, scale: 2 }), // for fractional shares
  limitPrice: decimal("limit_price", { precision: 10, scale: 2 }),
  stopPrice: decimal("stop_price", { precision: 10, scale: 2 }),
  trailPrice: decimal("trail_price", { precision: 10, scale: 2 }),
  trailPercent: decimal("trail_percent", { precision: 5, scale: 2 }),
  
  status: varchar("status").notNull().default("pending"), // pending, accepted, filled, partial_fill, canceled, rejected
  filledQty: decimal("filled_qty", { precision: 10, scale: 4 }).default("0"),
  filledAvgPrice: decimal("filled_avg_price", { precision: 10, scale: 2 }),
  
  extendedHours: boolean("extended_hours").default(false),
  
  submittedAt: timestamp("submitted_at").defaultNow(),
  filledAt: timestamp("filled_at"),
  canceledAt: timestamp("canceled_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
}));

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  submittedAt: true,
  filledAt: true,
  canceledAt: true,
  updatedAt: true,
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

// ============================================================================
// WATCHLISTS
// ============================================================================

export const watchlists = pgTable("watchlists", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  name: varchar("name").notNull(),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const watchlistItems = pgTable("watchlist_items", {
  id: serial("id").primaryKey(),
  watchlistId: integer("watchlist_id").references(() => watchlists.id, { onDelete: "cascade" }).notNull(),
  
  symbol: varchar("symbol").notNull(),
  rank: integer("rank").notNull().default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const watchlistRelations = relations(watchlists, ({ one, many }) => ({
  user: one(users, {
    fields: [watchlists.userId],
    references: [users.id],
  }),
  items: many(watchlistItems),
}));

export const watchlistItemRelations = relations(watchlistItems, ({ one }) => ({
  watchlist: one(watchlists, {
    fields: [watchlistItems.watchlistId],
    references: [watchlists.id],
  }),
}));

export const insertWatchlistSchema = createInsertSchema(watchlists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWatchlistItemSchema = createInsertSchema(watchlistItems).omit({
  id: true,
  createdAt: true,
});

export type Watchlist = typeof watchlists.$inferSelect;
export type InsertWatchlist = z.infer<typeof insertWatchlistSchema>;
export type WatchlistItem = typeof watchlistItems.$inferSelect;
export type InsertWatchlistItem = z.infer<typeof insertWatchlistItemSchema>;

// ============================================================================
// ALERTS
// ============================================================================

export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  symbol: varchar("symbol").notNull(),
  ruleType: varchar("rule_type").notNull(), // price_above, price_below, percent_change
  threshold: decimal("threshold", { precision: 10, scale: 2 }).notNull(),
  direction: varchar("direction"), // up or down (for percent_change)
  
  channel: varchar("channel").notNull().default("email"), // email, webhook
  webhookUrl: text("webhook_url"),
  
  active: boolean("active").default(true),
  triggered: boolean("triggered").default(false),
  triggeredAt: timestamp("triggered_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const alertRelations = relations(alerts, ({ one }) => ({
  user: one(users, {
    fields: [alerts.userId],
    references: [users.id],
  }),
}));

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  triggered: true,
  triggeredAt: true,
  createdAt: true,
  updatedAt: true,
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

// ============================================================================
// ACTIVITIES
// ============================================================================

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  type: varchar("type").notNull(), // trade, fill, transfer, dividend, alert_triggered
  symbol: varchar("symbol"),
  qty: decimal("qty", { precision: 10, scale: 4 }),
  price: decimal("price", { precision: 10, scale: 2 }),
  side: varchar("side"), // buy or sell
  
  description: text("description"),
  metadata: jsonb("metadata"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityRelations = relations(activities, ({ one }) => ({
  user: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
}));

export type Activity = typeof activities.$inferSelect;
export type InsertActivity = typeof activities.$inferInsert;

// ============================================================================
// PORTFOLIO SNAPSHOTS
// ============================================================================

export const portfolioSnapshots = pgTable("portfolio_snapshots", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  
  equity: decimal("equity", { precision: 12, scale: 2 }).notNull(),
  cash: decimal("cash", { precision: 12, scale: 2 }).notNull(),
  pnlDay: decimal("pnl_day", { precision: 12, scale: 2 }),
  pnlTotal: decimal("pnl_total", { precision: 12, scale: 2 }),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const portfolioSnapshotRelations = relations(portfolioSnapshots, ({ one }) => ({
  user: one(users, {
    fields: [portfolioSnapshots.userId],
    references: [users.id],
  }),
}));

export type PortfolioSnapshot = typeof portfolioSnapshots.$inferSelect;
export type InsertPortfolioSnapshot = typeof portfolioSnapshots.$inferInsert;
