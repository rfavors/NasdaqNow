// Complete API routes for Nasdaq-Now
import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertOrderSchema, insertWatchlistSchema, insertWatchlistItemSchema, insertAlertSchema } from "@shared/schema";
import { z } from "zod";
import { 
  createAlpacaClient, 
  isMarketOpen, 
  validateOrderQuantity, 
  calculateEstimatedCost, 
  validateBuyingPower 
} from "./alpaca";
import { createPolygonClient } from "./polygon";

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

  // Get account information (from Alpaca API)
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

      const isPaper = profile.mode === "PAPER";
      const alpaca = createAlpacaClient(isPaper);

      if (!alpaca) {
        // Fallback to mock data if API keys not configured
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
        return res.json(mockAccount);
      }

      // Get real account data from Alpaca
      const account = await alpaca.getAccount();
      res.json(account);
    } catch (error) {
      console.error("Error fetching account:", error);
      res.status(500).json({ message: "Failed to fetch account" });
    }
  });

  // Get positions
  app.get("/api/broker/positions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getBrokerageProfile(userId);
      const isPaper = profile?.mode === "PAPER";
      const alpaca = createAlpacaClient(isPaper);

      if (!alpaca) {
        // Fallback to database positions if API not available
        const positions = await storage.getPositions(userId);
        return res.json(positions);
      }

      // Get real positions from Alpaca and sync to database
      const alpacaPositions = await alpaca.getPositions();
      
      // Get current database positions to identify closed ones
      const dbPositions = await storage.getPositions(userId);
      const alpacaSymbols = new Set(alpacaPositions.map((p: any) => p.symbol));
      
      // Remove closed positions from database
      for (const dbPos of dbPositions) {
        if (!alpacaSymbols.has(dbPos.symbol)) {
          await storage.deletePosition(dbPos.id);
        }
      }
      
      // Sync active positions to our database
      for (const pos of alpacaPositions) {
        await storage.upsertPosition({
          userId,
          symbol: pos.symbol,
          qty: pos.qty,
          avgEntryPrice: pos.avg_entry_price,
          currentPrice: pos.current_price,
          marketValue: pos.market_value,
          costBasis: pos.cost_basis,
          unrealizedPl: pos.unrealized_pl,
          unrealizedPlPercent: pos.unrealized_plpc,
          side: pos.side,
        });
      }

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
      const profile = await storage.getBrokerageProfile(userId);
      const isPaper = profile?.mode === "PAPER";
      const alpaca = createAlpacaClient(isPaper);

      if (!alpaca) {
        // Fallback to database orders if API not available
        const orders = await storage.getOrders(userId);
        return res.json(orders);
      }

      // Get real orders from Alpaca and sync to database
      const alpacaOrders = await alpaca.getOrders({ status: "all", limit: 100 });
      
      // Sync orders to our database
      for (const order of alpacaOrders) {
        await storage.upsertOrder({
          userId,
          alpacaOrderId: order.id,
          symbol: order.symbol,
          qty: order.qty ? parseFloat(order.qty) : null,
          notional: order.notional || null,
          side: order.side,
          type: order.type,
          timeInForce: order.time_in_force,
          limitPrice: order.limit_price || null,
          stopPrice: order.stop_price || null,
          status: order.status,
          filledQty: order.filled_qty ? parseFloat(order.filled_qty) : null,
          filledAvgPrice: order.filled_avg_price || null,
          submittedAt: new Date(order.submitted_at),
          filledAt: order.filled_at ? new Date(order.filled_at) : null,
          canceledAt: order.canceled_at ? new Date(order.canceled_at) : null,
          failedAt: order.failed_at ? new Date(order.failed_at) : null,
        });
      }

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
      const profile = await storage.getBrokerageProfile(userId);
      const isPaper = profile?.mode === "PAPER";
      const alpaca = createAlpacaClient(isPaper);

      // Validate order data
      const orderData = insertOrderSchema.parse({
        ...req.body,
        userId,
        status: "pending_new",
      });

      if (!alpaca) {
        // Fallback to database-only order if API not available
        const order = await storage.createOrder({
          ...orderData,
          status: "accepted",
        });

        await storage.createActivity({
          userId,
          type: "trade",
          symbol: order.symbol,
          qty: order.qty?.toString(),
          price: order.limitPrice || "0",
          side: order.side,
          description: `${order.side === "buy" ? "Bought" : "Sold"} ${order.qty} shares of ${order.symbol}`,
        });

        return res.json(order);
      }

      // Validate order quantity
      if (orderData.qty && !validateOrderQuantity(orderData.qty.toString(), false)) {
        return res.status(400).json({ message: "Invalid order quantity" });
      }

      // Check market hours
      const clock = await alpaca.getClock();
      if (!isMarketOpen(clock) && !req.body.extended_hours) {
        return res.status(400).json({ 
          message: "Market is currently closed. Enable extended hours trading to place orders outside market hours." 
        });
      }

      // Validate buying power for buy orders
      if (orderData.side === "buy") {
        const account = await alpaca.getAccount();
        let estimatedPrice: string;

        if (orderData.type === "market" && !orderData.notional) {
          // Fetch current market price for market orders
          const apiKey = isPaper ? process.env.ALPACA_API_KEY_ID : process.env.ALPACA_LIVE_API_KEY_ID;
          const apiSecret = isPaper ? process.env.ALPACA_API_SECRET_KEY : process.env.ALPACA_LIVE_API_SECRET_KEY;

          if (!apiKey || !apiSecret) {
            return res.status(503).json({ 
              message: "Market data service unavailable. Cannot validate market order pricing." 
            });
          }

          try {
            const priceResponse = await fetch(
              `https://data.alpaca.markets/v2/stocks/${orderData.symbol}/trades/latest`,
              { 
                headers: { 
                  "APCA-API-KEY-ID": apiKey,
                  "APCA-API-SECRET-KEY": apiSecret
                } 
              }
            );

            if (!priceResponse.ok) {
              return res.status(400).json({ 
                message: `Unable to fetch current price for ${orderData.symbol}: ${priceResponse.status} ${priceResponse.statusText}` 
              });
            }

            const latestTrade = await priceResponse.json();
            const rawPrice = latestTrade?.trade?.p;

            // Treat null, undefined, or non-numeric prices as hard failures
            if (rawPrice === null || rawPrice === undefined || typeof rawPrice !== 'number' && typeof rawPrice !== 'string') {
              return res.status(400).json({ 
                message: `No trade data available for ${orderData.symbol}. Symbol may be halted or market data unavailable. Please use a limit order instead.` 
              });
            }

            estimatedPrice = rawPrice.toString();
            const priceNum = parseFloat(estimatedPrice);

            if (Number.isNaN(priceNum) || priceNum <= 0) {
              return res.status(400).json({ 
                message: `Invalid market price for ${orderData.symbol} (${estimatedPrice}). Please use a limit order instead.` 
              });
            }
          } catch (e) {
            console.error("Failed to fetch market price:", e);
            return res.status(503).json({ 
              message: "Market data service error. Cannot validate market order pricing." 
            });
          }
        } else if (orderData.notional) {
          // For notional orders, the notional amount IS the cost
          const notionalCost = parseFloat(orderData.notional.toString());
          if (!validateBuyingPower(orderData.side, notionalCost, account.buying_power)) {
            return res.status(400).json({ 
              message: "Insufficient buying power for this order" 
            });
          }
          estimatedPrice = "0"; // Skip further validation
        } else {
          estimatedPrice = orderData.limitPrice || orderData.stopPrice || "0";
          if (!estimatedPrice || parseFloat(estimatedPrice) <= 0) {
            return res.status(400).json({ 
              message: "Limit or stop orders must specify a valid price" 
            });
          }
        }

        if (estimatedPrice !== "0" && orderData.qty) {
          const estimatedCost = calculateEstimatedCost(
            orderData.side,
            orderData.qty.toString(),
            estimatedPrice
          );

          if (!validateBuyingPower(orderData.side, estimatedCost, account.buying_power)) {
            return res.status(400).json({ 
              message: "Insufficient buying power for this order" 
            });
          }
        }
      }

      // Place order with Alpaca
      const alpacaOrder = await alpaca.createOrder({
        symbol: orderData.symbol,
        qty: orderData.qty?.toString(),
        notional: orderData.notional?.toString(),
        side: orderData.side,
        type: orderData.type,
        time_in_force: orderData.timeInForce,
        limit_price: orderData.limitPrice || undefined,
        stop_price: orderData.stopPrice || undefined,
        extended_hours: req.body.extended_hours || false,
      });

      // Store order in database
      const order = await storage.createOrder({
        ...orderData,
        alpacaOrderId: alpacaOrder.id,
        status: alpacaOrder.status,
        submittedAt: new Date(alpacaOrder.submitted_at),
      });

      // Create activity record
      await storage.createActivity({
        userId,
        type: "trade",
        symbol: order.symbol,
        qty: order.qty?.toString(),
        price: order.limitPrice || order.stopPrice || "0",
        side: order.side,
        description: `Placed ${order.type} ${order.side} order for ${order.qty || order.notional} of ${order.symbol}`,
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

      const profile = await storage.getBrokerageProfile(userId);
      const isPaper = profile?.mode === "PAPER";
      const alpaca = createAlpacaClient(isPaper);

      if (!alpaca || !order.alpacaOrderId) {
        // Fallback to database-only cancellation
        await storage.updateOrder(orderId, {
          status: "canceled",
          canceledAt: new Date(),
        });
        return res.json({ success: true });
      }

      // Cancel order with Alpaca
      await alpaca.cancelOrder(order.alpacaOrderId);

      // Update database
      await storage.updateOrder(orderId, {
        status: "canceled",
        canceledAt: new Date(),
      });

      // Create activity record
      await storage.createActivity({
        userId,
        type: "account",
        symbol: order.symbol,
        description: `Canceled ${order.type} ${order.side} order for ${order.qty || order.notional} of ${order.symbol}`,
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

      const polygon = createPolygonClient();

      if (!polygon) {
        // Fallback to mock data if Polygon API key not available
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
        return res.json(mockResults);
      }

      const results = await polygon.searchSymbols(query);
      res.json(results);
    } catch (error) {
      console.error("Error searching symbols:", error);
      res.status(500).json({ message: "Failed to search symbols" });
    }
  });

  // Get quote for a symbol
  app.get("/api/market/quote/:symbol", isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const polygon = createPolygonClient();

      if (!polygon) {
        // Fallback to mock data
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
        return res.json(mockQuote);
      }

      const quote = await polygon.getQuote(symbol.toUpperCase());
      res.json(quote);
    } catch (error: any) {
      console.error("Error fetching quote:", error);
      res.status(500).json({ message: error.message || "Failed to fetch quote" });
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

      const polygon = createPolygonClient();

      if (!polygon) {
        // Fallback to mock data
        const quotes: Record<string, any> = {};
        symbols.forEach((symbol) => {
          quotes[symbol] = {
            symbol,
            price: 150 + Math.random() * 50,
            change: (Math.random() - 0.5) * 10,
            change_percent: (Math.random() - 0.5) * 5,
          };
        });
        return res.json(quotes);
      }

      const quotes = await polygon.getBatchQuotes(symbols);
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
      const polygon = createPolygonClient();

      if (!polygon) {
        // Fallback to mock data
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
        return res.json(chartData);
      }

      const chartData = await polygon.getBars(symbol.toUpperCase(), timeRange);
      res.json(chartData);
    } catch (error: any) {
      console.error("Error fetching chart:", error);
      res.status(500).json({ message: error.message || "Failed to fetch chart" });
    }
  });

  // Get news for a symbol
  app.get("/api/market/news/:symbol", isAuthenticated, async (req: any, res) => {
    try {
      const { symbol } = req.params;
      const polygon = createPolygonClient();

      if (!polygon) {
        // Fallback to mock news data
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
        return res.json(mockNews);
      }

      const news = await polygon.getNews(symbol.toUpperCase(), 10);
      res.json(news);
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
