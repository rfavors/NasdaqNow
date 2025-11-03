// Alpaca Markets API Client for Paper and Live Trading
import type { User } from "@shared/schema";

// Alpaca API Configuration
const ALPACA_PAPER_BASE_URL = "https://paper-api.alpaca.markets";
const ALPACA_LIVE_BASE_URL = "https://api.alpaca.markets";
const ALPACA_DATA_BASE_URL = "https://data.alpaca.markets";

interface AlpacaConfig {
  apiKey: string;
  apiSecret: string;
  paper: boolean;
}

class AlpacaClient {
  private config: AlpacaConfig;
  private baseUrl: string;

  constructor(config: AlpacaConfig) {
    this.config = config;
    this.baseUrl = config.paper ? ALPACA_PAPER_BASE_URL : ALPACA_LIVE_BASE_URL;
  }

  private get headers() {
    return {
      "APCA-API-KEY-ID": this.config.apiKey,
      "APCA-API-SECRET-KEY": this.config.apiSecret,
      "Content-Type": "application/json",
    };
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.headers,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `Alpaca API error: ${response.status}`);
    }

    // Handle 204 No Content responses (e.g., DELETE operations)
    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return null;
    }

    return response.json();
  }

  // ============================================================================
  // ACCOUNT ENDPOINTS
  // ============================================================================

  async getAccount() {
    return this.request("/v2/account");
  }

  async getAccountPortfolioHistory(params: {
    period?: string;
    timeframe?: string;
    date_end?: string;
    extended_hours?: boolean;
  } = {}) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/v2/account/portfolio/history${queryParams ? `?${queryParams}` : ""}`);
  }

  // ============================================================================
  // POSITIONS ENDPOINTS
  // ============================================================================

  async getPositions() {
    return this.request("/v2/positions");
  }

  async getPosition(symbolOrAssetId: string) {
    return this.request(`/v2/positions/${symbolOrAssetId}`);
  }

  async closePosition(symbolOrAssetId: string, qty?: string, percentage?: string) {
    const body: any = {};
    if (qty) body.qty = qty;
    if (percentage) body.percentage = percentage;
    
    return this.request(`/v2/positions/${symbolOrAssetId}`, {
      method: "DELETE",
      body: Object.keys(body).length > 0 ? JSON.stringify(body) : undefined,
    });
  }

  async closeAllPositions(cancel_orders?: boolean) {
    const query = cancel_orders !== undefined ? `?cancel_orders=${cancel_orders}` : "";
    return this.request(`/v2/positions${query}`, {
      method: "DELETE",
    });
  }

  // ============================================================================
  // ORDERS ENDPOINTS
  // ============================================================================

  async getOrders(params: {
    status?: "open" | "closed" | "all";
    limit?: number;
    after?: string;
    until?: string;
    direction?: "asc" | "desc";
    nested?: boolean;
    symbols?: string;
  } = {}) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/v2/orders${queryParams ? `?${queryParams}` : ""}`);
  }

  async getOrder(orderId: string, nested?: boolean) {
    const query = nested !== undefined ? `?nested=${nested}` : "";
    return this.request(`/v2/orders/${orderId}${query}`);
  }

  async createOrder(order: {
    symbol: string;
    qty?: string;
    notional?: string;
    side: "buy" | "sell";
    type: "market" | "limit" | "stop" | "stop_limit" | "trailing_stop";
    time_in_force: "day" | "gtc" | "opg" | "cls" | "ioc" | "fok";
    limit_price?: string;
    stop_price?: string;
    trail_price?: string;
    trail_percent?: string;
    extended_hours?: boolean;
    client_order_id?: string;
    order_class?: "simple" | "bracket" | "oco" | "oto";
    take_profit?: {
      limit_price: string;
    };
    stop_loss?: {
      stop_price: string;
      limit_price?: string;
    };
  }) {
    return this.request("/v2/orders", {
      method: "POST",
      body: JSON.stringify(order),
    });
  }

  async replaceOrder(orderId: string, updates: {
    qty?: string;
    time_in_force?: string;
    limit_price?: string;
    stop_price?: string;
    trail?: string;
    client_order_id?: string;
  }) {
    return this.request(`/v2/orders/${orderId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async cancelOrder(orderId: string) {
    return this.request(`/v2/orders/${orderId}`, {
      method: "DELETE",
    });
  }

  async cancelAllOrders() {
    return this.request("/v2/orders", {
      method: "DELETE",
    });
  }

  // ============================================================================
  // ASSETS ENDPOINTS
  // ============================================================================

  async getAssets(params: {
    status?: "active" | "inactive";
    asset_class?: string;
    exchange?: string;
  } = {}) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/v2/assets${queryParams ? `?${queryParams}` : ""}`);
  }

  async getAsset(symbolOrAssetId: string) {
    return this.request(`/v2/assets/${symbolOrAssetId}`);
  }

  // ============================================================================
  // CLOCK & CALENDAR ENDPOINTS
  // ============================================================================

  async getClock() {
    return this.request("/v2/clock");
  }

  async getCalendar(params: {
    start?: string;
    end?: string;
  } = {}) {
    const queryParams = new URLSearchParams(params as any).toString();
    return this.request(`/v2/calendar${queryParams ? `?${queryParams}` : ""}`);
  }

  // ============================================================================
  // WATCHLISTS ENDPOINTS
  // ============================================================================

  async getWatchlists() {
    return this.request("/v2/watchlists");
  }

  async getWatchlist(watchlistId: string) {
    return this.request(`/v2/watchlists/${watchlistId}`);
  }

  async createWatchlist(data: { name: string; symbols?: string[] }) {
    return this.request("/v2/watchlists", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateWatchlist(watchlistId: string, data: {
    name?: string;
    symbols?: string[];
  }) {
    return this.request(`/v2/watchlists/${watchlistId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteWatchlist(watchlistId: string) {
    return this.request(`/v2/watchlists/${watchlistId}`, {
      method: "DELETE",
    });
  }

  async addSymbolToWatchlist(watchlistId: string, symbol: string) {
    return this.request(`/v2/watchlists/${watchlistId}`, {
      method: "POST",
      body: JSON.stringify({ symbol }),
    });
  }

  async removeSymbolFromWatchlist(watchlistId: string, symbol: string) {
    return this.request(`/v2/watchlists/${watchlistId}/${symbol}`, {
      method: "DELETE",
    });
  }
}

// Factory function to create Alpaca client
export function createAlpacaClient(paper: boolean = true): AlpacaClient | null {
  const apiKey = paper 
    ? process.env.ALPACA_API_KEY_ID 
    : process.env.ALPACA_LIVE_API_KEY_ID;
  const apiSecret = paper 
    ? process.env.ALPACA_API_SECRET_KEY 
    : process.env.ALPACA_LIVE_API_SECRET_KEY;

  if (!apiKey || !apiSecret) {
    console.warn(`Alpaca API credentials not found for ${paper ? "paper" : "live"} trading`);
    return null;
  }

  return new AlpacaClient({
    apiKey,
    apiSecret,
    paper,
  });
}

// Helper functions for validation
export function isMarketOpen(clock: any): boolean {
  return clock.is_open === true;
}

export function validateOrderQuantity(qty: string, fractionalAllowed: boolean = false): boolean {
  const quantity = parseFloat(qty);
  if (isNaN(quantity) || quantity <= 0) {
    return false;
  }
  if (!fractionalAllowed && !Number.isInteger(quantity)) {
    return false;
  }
  return true;
}

export function calculateEstimatedCost(
  side: "buy" | "sell",
  qty: string,
  price: string,
): number {
  if (side === "sell") return 0; // Selling doesn't require buying power
  return parseFloat(qty) * parseFloat(price);
}

export function validateBuyingPower(
  side: "buy" | "sell",
  estimatedCost: number,
  buyingPower: string,
): boolean {
  if (side === "sell") return true;
  return estimatedCost <= parseFloat(buyingPower);
}
