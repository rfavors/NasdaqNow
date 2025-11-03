// Complete API routes for Nasdaq-Now
import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertOrderSchema, insertWatchlistSchema, insertWatchlistItemSchema, insertAlertSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication middleware
  await setupAuth(app);

  // ============================================================================
  // AUTH ROUTES
  // ============================================================================

  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch("/api/user/theme", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { theme } = req.body;
      await storage.updateUserTheme(userId, theme);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating theme:", error);
      res.status(500).json({ message: "Failed to update theme" });
    }
  });

  // ============================================================================
  // BROKER/ALPACA ROUTES (Paper Trading)
  // ============================================================================

  // Get account information (mocked for paper trading)
  app.get("/api/broker/account", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let profile = await storage.getBrokerageProfile(userId);

      if (!profile) {
        profile = await storage.upsertBrokerageProfile({
          userId,
          mode: "PAPER",
          kycStatus: "approved",
          pdtFlag: false,
        });
      }

      // Return mock paper trading account data
      const mockAccount = {
        id: profile.alpacaAccountId || `paper-${userId}`,
        account_number: profile.alpacaAccountId || `PA${Date.now()}`,
        status: "ACTIVE",
        currency: "USD",
        buying_power: "100000.00",
        cash: "100000.00",
        portfolio_value: "100000.00",
        pattern_day_trader: profile.pdtFlag,
        trading_blocked: false,
        transfers_blocked: false,
        account_blocked: false,
        created_at: profile.createdAt,
        trade_suspended_by_user: false,
        multiplier: "4",
        shorting_enabled: true,
        equity: "100000.00",
        last_equity: "100000.00",
        long_market_value: "0.00",
        short_market_value: "0.00",
        initial_margin: "0.00",
        maintenance_margin: "0.00",
        last_maintenance_margin: "0.00",
        sma: "0.00",
        daytrade_count: 0,
        equity_change: "0.00",
        equity_change_percent: "0.00",
      };

      res.json(mockAccount);
    } catch (error) {
      console.error("Error fetching account:", error);
      res.status(500).json({ message: "Failed to fetch account" });
    }
  });

  // Get positions
  app.get("/api/broker/positions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const positions = await storage.getPositions(userId);
      res.json(positions);
    } catch (error) {
      console.error("Error fetching positions:", error);
      res.status(500).json({ message: "Failed to fetch positions" });
    }
  });

  // Get orders
  app.get("/api/broker/orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const orders = await storage.getOrders(userId);
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  // Place order
  app.post("/api/broker/orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const orderData = insertOrderSchema.parse({
        ...req.body,
        userId,
        status: "accepted",
      });

      const order = await storage.createOrder(orderData);

      // Create activity record
      await storage.createActivity({
        userId,
        type: "trade",
        symbol: order.symbol,
        qty: order.qty?.toString(),
        price: order.limitPrice || "0",
        side: order.side,
        description: `${order.side === "buy" ? "Bought" : "Sold"} ${order.qty} shares of ${order.symbol}`,
      });

      res.json(order);
    } catch (error: any) {
      console.error("Error placing order:", error);
      res.status(400).json({ message: error.message || "Failed to place order" });
    }
  });

  // Cancel order
  app.delete("/api/broker/orders/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const orderId = parseInt(req.params.id);
      const order = await storage.getOrder(orderId);

      if (!order || order.userId !== userId) {
        return res.status(404).json({ message: "Order not found" });
      }

      await storage.updateOrder(orderId, {
        status: "canceled",
        canceledAt: new Date(),
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error canceling order:", error);
      res.status(500).json({ message: "Failed to cancel order" });
    }
  });

  // ============================================================================
  // MARKET DATA ROUTES (Polygon.io / Mock Data)
  // ============================================================================

  // Search symbols
  app.get("/api/market/search", isAuthenticated, async (req: any, res) => {
    try {
      const query = (req.query.debouncedQuery || "").toUpperCase();

      if (!query) {
        return res.json([]);
      }

      // Mock search results - in production, this would call Polygon.io
      const mockResults = [
        { symbol: "AAPL", name: "Apple Inc.", type: "CS" },
        { symbol: "MSFT", name: "Microsoft Corporation", type: "CS" },
        { symbol: "GOOGL", name: "Alphabet Inc. Class A", type: "CS" },
        { symbol: "AMZN", name: "Amazon.com Inc.", type: "CS" },
        { symbol: "NVDA", name: "NVIDIA Corporation", type: "CS" },
        { symbol: "TSLA", name: "Tesla, Inc.", type: "CS" },
        { symbol: "META", name: "Meta Platforms Inc.", type: "CS" },
        { symbol: "NFLX", name: "Netflix Inc.", type: "CS" },
        { symbol: "AMD", name: "Advanced Micro Devices, Inc.", type: "CS" },
        { symbol: "INTC", name: "Intel Corporation", type: "CS" },
      ].filter((s) => s.symbol.includes(query) || s.name.toUpperCase().includes(query));

      res.json(mockResults);
    } catch (error) {
      console.error("Error searching symbols:", error);
      res.status(500).json({ message: "Failed to search symbols" });
    }
  });

  // Get quote for a symbol
  app.get("/api/market/quote/:symbol", isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;

      // Mock quote data - in production, this would call Polygon.io
      const mockQuote = {
        symbol: symbol.toUpperCase(),
        name: `${symbol.toUpperCase()} Inc.`,
        price: 150.25 + Math.random() * 50,
        change: (Math.random() - 0.5) * 10,
        change_percent: (Math.random() - 0.5) * 5,
        open: 145.50 + Math.random() * 50,
        high: 155.75 + Math.random() * 50,
        low: 144.25 + Math.random() * 50,
        volume: Math.floor(Math.random() * 10000000) + 1000000,
        last: 150.25 + Math.random() * 50,
      };

      res.json(mockQuote);
    } catch (error) {
      console.error("Error fetching quote:", error);
      res.status(500).json({ message: "Failed to fetch quote" });
    }
  });

  // Get quotes for multiple symbols (for watchlists)
  app.get("/api/market/quotes", isAuthenticated, async (req: any, res) => {
    try {
      const watchlists = req.query.watchlists;
      const symbols: string[] = [];

      if (watchlists && Array.isArray(watchlists)) {
        watchlists.forEach((wl: any) => {
          if (wl.items && Array.isArray(wl.items)) {
            wl.items.forEach((item: any) => {
              if (item.symbol) symbols.push(item.symbol);
            });
          }
        });
      }

      const quotes: Record<string, any> = {};
      symbols.forEach((symbol) => {
        quotes[symbol] = {
          symbol,
          price: 150 + Math.random() * 50,
          change: (Math.random() - 0.5) * 10,
          change_percent: (Math.random() - 0.5) * 5,
        };
      });

      res.json(quotes);
    } catch (error) {
      console.error("Error fetching quotes:", error);
      res.status(500).json({ message: "Failed to fetch quotes" });
    }
  });

  // Get chart data for a symbol
  app.get("/api/market/chart/:symbol", isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const timeRange = req.query.timeRange || "1D";

      // Generate mock chart data - in production, this would call Polygon.io
      const dataPoints = timeRange === "1D" ? 78 : timeRange === "5D" ? 390 : 30;
      const basePrice = 150;
      let currentPrice = basePrice;

      const chartData = Array.from({ length: dataPoints }, (_, i) => {
        currentPrice += (Math.random() - 0.5) * 2;
        return {
          timestamp: new Date(Date.now() - (dataPoints - i) * 3600000).toISOString().split("T")[0],
          close: currentPrice,
          open: currentPrice + (Math.random() - 0.5),
          high: currentPrice + Math.random() * 2,
          low: currentPrice - Math.random() * 2,
          volume: Math.floor(Math.random() * 1000000),
        };
      });

      res.json(chartData);
    } catch (error) {
      console.error("Error fetching chart:", error);
      res.status(500).json({ message: "Failed to fetch chart" });
    }
  });

  // Get news for a symbol
  app.get("/api/market/news/:symbol", isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;

      // Mock news data - in production, this would call Polygon.io or a news API
      const mockNews = [
        {
          title: `${symbol} Reports Strong Quarterly Earnings`,
          summary: `${symbol} exceeded analyst expectations with strong revenue growth.`,
          source: "Financial Times",
          published_at: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          title: `Analysts Upgrade ${symbol} Price Target`,
          summary: `Multiple analysts have raised their price targets for ${symbol} stock.`,
          source: "Bloomberg",
          published_at: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          title: `${symbol} Announces New Product Launch`,
          summary: `${symbol} unveiled its latest innovation at a press conference today.`,
          source: "TechCrunch",
          published_at: new Date(Date.now() - 86400000).toISOString(),
        },
      ];

      res.json(mockNews);
    } catch (error) {
      console.error("Error fetching news:", error);
      res.status(500).json({ message: "Failed to fetch news" });
    }
  });

  // ============================================================================
  // WATCHLIST ROUTES
  // ============================================================================

  app.get("/api/watchlists", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const watchlists = await storage.getWatchlists(userId);
      res.json(watchlists);
    } catch (error) {
      console.error("Error fetching watchlists:", error);
      res.status(500).json({ message: "Failed to fetch watchlists" });
    }
  });

  app.post("/api/watchlists", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const watchlistData = insertWatchlistSchema.parse({
        ...req.body,
        userId,
      });

      const watchlist = await storage.createWatchlist(watchlistData);
      res.json(watchlist);
    } catch (error: any) {
      console.error("Error creating watchlist:", error);
      res.status(400).json({ message: error.message || "Failed to create watchlist" });
    }
  });

  app.delete("/api/watchlists/:id", isAuthenticated, async (req: any, res) => {
    try {
      const watchlistId = parseInt(req.params.id);
      await storage.deleteWatchlist(watchlistId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting watchlist:", error);
      res.status(500).json({ message: "Failed to delete watchlist" });
    }
  });

  app.post("/api/watchlists/:id/items", isAuthenticated, async (req: any, res) => {
    try {
      const watchlistId = parseInt(req.params.id);
      const itemData = insertWatchlistItemSchema.parse({
        ...req.body,
        watchlistId,
      });

      const item = await storage.addWatchlistItem(itemData);
      res.json(item);
    } catch (error: any) {
      console.error("Error adding watchlist item:", error);
      res.status(400).json({ message: error.message || "Failed to add item" });
    }
  });

  app.delete("/api/watchlist-items/:id", isAuthenticated, async (req: any, res) => {
    try {
      const itemId = parseInt(req.params.id);
      await storage.deleteWatchlistItem(itemId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting watchlist item:", error);
      res.status(500).json({ message: "Failed to delete item" });
    }
  });

  // ============================================================================
  // ALERT ROUTES
  // ============================================================================

  app.get("/api/alerts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const alerts = await storage.getAlerts(userId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.post("/api/alerts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const alertData = insertAlertSchema.parse({
        ...req.body,
        userId,
      });

      const alert = await storage.createAlert(alertData);
      res.json(alert);
    } catch (error: any) {
      console.error("Error creating alert:", error);
      res.status(400).json({ message: error.message || "Failed to create alert" });
    }
  });

  app.patch("/api/alerts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const alertId = parseInt(req.params.id);
      const alert = await storage.updateAlert(alertId, req.body);
      res.json(alert);
    } catch (error) {
      console.error("Error updating alert:", error);
      res.status(500).json({ message: "Failed to update alert" });
    }
  });

  app.delete("/api/alerts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const alertId = parseInt(req.params.id);
      await storage.deleteAlert(alertId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting alert:", error);
      res.status(500).json({ message: "Failed to delete alert" });
    }
  });

  // ============================================================================
  // ACTIVITY ROUTES
  // ============================================================================

  app.get("/api/activities", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const activities = await storage.getActivities(userId);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  // ============================================================================
  // CREATE HTTP + WEBSOCKET SERVER
  // ============================================================================

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws: WebSocket) => {
    console.log("WebSocket client connected");

    // Send a welcome message
    ws.send(JSON.stringify({ type: "connected", message: "Connected to Nasdaq-Now" }));

    // Handle messages from client
    ws.on("message", (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        console.log("Received WebSocket message:", data);

        // Handle subscribe to symbols for real-time quotes
        if (data.type === "subscribe" && data.symbols) {
          // In production, this would subscribe to real-time feeds
          console.log("Subscribed to symbols:", data.symbols);
        }
      } catch (error) {
        console.error("Error processing WebSocket message:", error);
      }
    });

    ws.on("close", () => {
      console.log("WebSocket client disconnected");
    });
  });

  // Broadcast real-time quote updates (mock implementation)
  setInterval(() => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        const mockQuote = {
          type: "quote",
          symbol: "AAPL",
          price: 150 + Math.random() * 50,
          change: (Math.random() - 0.5) * 10,
          timestamp: new Date().toISOString(),
        };
        client.send(JSON.stringify(mockQuote));
      }
    });
  }, 5000);

  return httpServer;
}
