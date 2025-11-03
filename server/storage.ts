// Database storage implementation for Nasdaq-Now
import {
  users,
  brokerageProfiles,
  positions,
  orders,
  watchlists,
  watchlistItems,
  alerts,
  activities,
  portfolioSnapshots,
  type User,
  type UpsertUser,
  type BrokerageProfile,
  type InsertBrokerageProfile,
  type Position,
  type InsertPosition,
  type Order,
  type InsertOrder,
  type Watchlist,
  type InsertWatchlist,
  type WatchlistItem,
  type InsertWatchlistItem,
  type Alert,
  type InsertAlert,
  type Activity,
  type InsertActivity,
  type PortfolioSnapshot,
  type InsertPortfolioSnapshot,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserTheme(id: string, theme: string): Promise<void>;
  updateUserSubscription(id: string, data: Partial<User>): Promise<User>;

  // Brokerage Profile operations
  getBrokerageProfile(userId: string): Promise<BrokerageProfile | undefined>;
  upsertBrokerageProfile(profile: InsertBrokerageProfile): Promise<BrokerageProfile>;

  // Position operations
  getPositions(userId: string): Promise<Position[]>;
  getPositionBySymbol(userId: string, symbol: string): Promise<Position | undefined>;
  upsertPosition(position: InsertPosition): Promise<Position>;
  deletePosition(id: number): Promise<void>;

  // Order operations
  getOrders(userId: string): Promise<Order[]>;
  getOrder(id: number): Promise<Order | undefined>;
  getOrderByAlpacaId(alpacaOrderId: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  upsertOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, data: Partial<Order>): Promise<Order>;
  deleteOrder(id: number): Promise<void>;

  // Watchlist operations
  getWatchlists(userId: string): Promise<Watchlist[]>;
  getWatchlist(id: number): Promise<Watchlist | undefined>;
  createWatchlist(watchlist: InsertWatchlist): Promise<Watchlist>;
  deleteWatchlist(id: number): Promise<void>;

  // Watchlist Item operations
  getWatchlistItems(watchlistId: number): Promise<WatchlistItem[]>;
  addWatchlistItem(item: InsertWatchlistItem): Promise<WatchlistItem>;
  deleteWatchlistItem(id: number): Promise<void>;

  // Alert operations
  getAlerts(userId: string): Promise<Alert[]>;
  getActiveAlerts(): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: number, data: Partial<Alert>): Promise<Alert>;
  deleteAlert(id: number): Promise<void>;

  // Activity operations
  getActivities(userId: string, limit?: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Portfolio snapshot operations
  createPortfolioSnapshot(snapshot: InsertPortfolioSnapshot): Promise<PortfolioSnapshot>;
  getPortfolioSnapshots(userId: string, limit?: number): Promise<PortfolioSnapshot[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserTheme(id: string, theme: string): Promise<void> {
    await db
      .update(users)
      .set({ theme, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async updateUserSubscription(id: string, data: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Brokerage Profile operations
  async getBrokerageProfile(userId: string): Promise<BrokerageProfile | undefined> {
    const [profile] = await db
      .select()
      .from(brokerageProfiles)
      .where(eq(brokerageProfiles.userId, userId));
    return profile;
  }

  async upsertBrokerageProfile(profileData: InsertBrokerageProfile): Promise<BrokerageProfile> {
    const existing = await this.getBrokerageProfile(profileData.userId);

    if (existing) {
      const [profile] = await db
        .update(brokerageProfiles)
        .set({ ...profileData, updatedAt: new Date() })
        .where(eq(brokerageProfiles.userId, profileData.userId))
        .returning();
      return profile;
    } else {
      const [profile] = await db
        .insert(brokerageProfiles)
        .values(profileData)
        .returning();
      return profile;
    }
  }

  // Position operations
  async getPositions(userId: string): Promise<Position[]> {
    return await db
      .select()
      .from(positions)
      .where(eq(positions.userId, userId));
  }

  async getPositionBySymbol(userId: string, symbol: string): Promise<Position | undefined> {
    const [position] = await db
      .select()
      .from(positions)
      .where(and(eq(positions.userId, userId), eq(positions.symbol, symbol)));
    return position;
  }

  async upsertPosition(positionData: InsertPosition): Promise<Position> {
    const existing = await this.getPositionBySymbol(positionData.userId, positionData.symbol);

    if (existing) {
      const [position] = await db
        .update(positions)
        .set({ ...positionData, updatedAt: new Date() })
        .where(and(
          eq(positions.userId, positionData.userId),
          eq(positions.symbol, positionData.symbol)
        ))
        .returning();
      return position;
    } else {
      const [position] = await db
        .insert(positions)
        .values(positionData)
        .returning();
      return position;
    }
  }

  async deletePosition(id: number): Promise<void> {
    await db.delete(positions).where(eq(positions.id, id));
  }

  // Order operations
  async getOrders(userId: string): Promise<Order[]> {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.submittedAt));
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrderByAlpacaId(alpacaOrderId: string): Promise<Order | undefined> {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.alpacaOrderId, alpacaOrderId));
    return order;
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async upsertOrder(orderData: InsertOrder): Promise<Order> {
    if (orderData.alpacaOrderId) {
      const existing = await this.getOrderByAlpacaId(orderData.alpacaOrderId);
      
      if (existing) {
        const [order] = await db
          .update(orders)
          .set({ ...orderData, updatedAt: new Date() })
          .where(eq(orders.alpacaOrderId, orderData.alpacaOrderId))
          .returning();
        return order;
      }
    }

    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async updateOrder(id: number, data: Partial<Order>): Promise<Order> {
    const [order] = await db
      .update(orders)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async deleteOrder(id: number): Promise<void> {
    await db.delete(orders).where(eq(orders.id, id));
  }

  // Watchlist operations
  async getWatchlists(userId: string): Promise<Watchlist[]> {
    const watchlistsData = await db
      .select()
      .from(watchlists)
      .where(eq(watchlists.userId, userId));

    // Fetch items for each watchlist
    const watchlistsWithItems = await Promise.all(
      watchlistsData.map(async (watchlist) => {
        const items = await this.getWatchlistItems(watchlist.id);
        return { ...watchlist, items };
      })
    );

    return watchlistsWithItems;
  }

  async getWatchlist(id: number): Promise<Watchlist | undefined> {
    const [watchlist] = await db
      .select()
      .from(watchlists)
      .where(eq(watchlists.id, id));
    return watchlist;
  }

  async createWatchlist(watchlistData: InsertWatchlist): Promise<Watchlist> {
    const [watchlist] = await db
      .insert(watchlists)
      .values(watchlistData)
      .returning();
    return watchlist;
  }

  async deleteWatchlist(id: number): Promise<void> {
    await db.delete(watchlists).where(eq(watchlists.id, id));
  }

  // Watchlist Item operations
  async getWatchlistItems(watchlistId: number): Promise<WatchlistItem[]> {
    return await db
      .select()
      .from(watchlistItems)
      .where(eq(watchlistItems.watchlistId, watchlistId));
  }

  async addWatchlistItem(itemData: InsertWatchlistItem): Promise<WatchlistItem> {
    const [item] = await db
      .insert(watchlistItems)
      .values(itemData)
      .returning();
    return item;
  }

  async deleteWatchlistItem(id: number): Promise<void> {
    await db.delete(watchlistItems).where(eq(watchlistItems.id, id));
  }

  // Alert operations
  async getAlerts(userId: string): Promise<Alert[]> {
    return await db
      .select()
      .from(alerts)
      .where(eq(alerts.userId, userId))
      .orderBy(desc(alerts.createdAt));
  }

  async getActiveAlerts(): Promise<Alert[]> {
    return await db
      .select()
      .from(alerts)
      .where(and(eq(alerts.active, true), eq(alerts.triggered, false)));
  }

  async createAlert(alertData: InsertAlert): Promise<Alert> {
    const [alert] = await db.insert(alerts).values(alertData).returning();
    return alert;
  }

  async updateAlert(id: number, data: Partial<Alert>): Promise<Alert> {
    const [alert] = await db
      .update(alerts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(alerts.id, id))
      .returning();
    return alert;
  }

  async deleteAlert(id: number): Promise<void> {
    await db.delete(alerts).where(eq(alerts.id, id));
  }

  // Activity operations
  async getActivities(userId: string, limit: number = 100): Promise<Activity[]> {
    return await db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt))
      .limit(limit);
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db
      .insert(activities)
      .values(activityData)
      .returning();
    return activity;
  }

  // Portfolio snapshot operations
  async createPortfolioSnapshot(snapshotData: InsertPortfolioSnapshot): Promise<PortfolioSnapshot> {
    const [snapshot] = await db
      .insert(portfolioSnapshots)
      .values(snapshotData)
      .returning();
    return snapshot;
  }

  async getPortfolioSnapshots(userId: string, limit: number = 30): Promise<PortfolioSnapshot[]> {
    return await db
      .select()
      .from(portfolioSnapshots)
      .where(eq(portfolioSnapshots.userId, userId))
      .orderBy(desc(portfolioSnapshots.createdAt))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();
