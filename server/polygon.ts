import type { Request, Response, NextFunction } from "express";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class QuoteCache {
  private cache = new Map<string, CacheEntry<PolygonQuote>>();
  private batchCache = new Map<string, CacheEntry<Record<string, PolygonQuote>>>();
  private ttl: number;

  constructor(ttlSeconds: number = 10) {
    this.ttl = ttlSeconds * 1000;
  }

  get(symbol: string): PolygonQuote | null {
    const entry = this.cache.get(symbol.toUpperCase());
    if (!entry) return null;

    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(symbol.toUpperCase());
      return null;
    }

    return entry.data;
  }

  set(symbol: string, quote: PolygonQuote): void {
    this.cache.set(symbol.toUpperCase(), {
      data: quote,
      timestamp: Date.now(),
    });
  }

  getBatch(symbols: string[]): Record<string, PolygonQuote> | null {
    const key = symbols.map(s => s.toUpperCase()).sort().join(',');
    const entry = this.batchCache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.timestamp > this.ttl) {
      this.batchCache.delete(key);
      return null;
    }

    return entry.data;
  }

  setBatch(symbols: string[], quotes: Record<string, PolygonQuote>): void {
    const key = symbols.map(s => s.toUpperCase()).sort().join(',');
    this.batchCache.set(key, {
      data: quotes,
      timestamp: Date.now(),
    });
  }

  clear(): void {
    this.cache.clear();
    this.batchCache.clear();
  }
}

export interface PolygonQuote {
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
  last?: number;
  prevClose?: number;
}

export interface PolygonSymbol {
  symbol: string;
  name: string;
  type: string;
}

export interface PolygonBar {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PolygonNews {
  title: string;
  summary: string;
  source: string;
  published_at: string;
  url?: string;
  image_url?: string;
}

export class PolygonClient {
  private apiKey: string;
  private baseUrl = "https://api.polygon.io";
  private quoteCache: QuoteCache;

  constructor(apiKey: string, cacheTtlSeconds: number = 10) {
    this.apiKey = apiKey;
    this.quoteCache = new QuoteCache(cacheTtlSeconds);
  }

  private async request<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    url.searchParams.append("apiKey", this.apiKey);
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value.toString());
      }
    });

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error(`Polygon API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async searchSymbols(query: string): Promise<PolygonSymbol[]> {
    try {
      const data = await this.request<any>("/v3/reference/tickers", {
        search: query,
        active: true,
        market: "stocks",
        limit: 20,
      });

      if (!data.results || !Array.isArray(data.results)) {
        return [];
      }

      return data.results.map((ticker: any) => ({
        symbol: ticker.ticker,
        name: ticker.name || ticker.ticker,
        type: ticker.type || "CS",
      }));
    } catch (error) {
      console.error("Polygon search error:", error);
      return [];
    }
  }

  async getQuote(symbol: string): Promise<PolygonQuote> {
    const normalizedSymbol = symbol.toUpperCase();
    
    const cached = this.quoteCache.get(normalizedSymbol);
    if (cached) {
      console.log(`Cache hit for ${normalizedSymbol}`);
      return cached;
    }

    try {
      const [snapshotData, prevCloseData] = await Promise.all([
        this.request<any>(`/v2/snapshot/locale/us/markets/stocks/tickers/${normalizedSymbol}`),
        this.request<any>(`/v2/aggs/ticker/${normalizedSymbol}/prev`, { adjusted: true }),
      ]);

      const ticker = snapshotData?.ticker;
      const prevClose = prevCloseData?.results?.[0];

      if (!ticker) {
        throw new Error(`No data found for ${normalizedSymbol}`);
      }

      const currentPrice = ticker.lastTrade?.p || ticker.day?.c || 0;
      const prevClosePrice = prevClose?.c || ticker.prevDay?.c || currentPrice;
      const change = currentPrice - prevClosePrice;
      const changePercent = prevClosePrice > 0 ? (change / prevClosePrice) * 100 : 0;

      const quote = {
        symbol: normalizedSymbol,
        price: currentPrice,
        change: parseFloat(change.toFixed(2)),
        change_percent: parseFloat(changePercent.toFixed(2)),
        open: ticker.day?.o || ticker.prevDay?.o,
        high: ticker.day?.h || ticker.prevDay?.h,
        low: ticker.day?.l || ticker.prevDay?.l,
        volume: ticker.day?.v || ticker.prevDay?.v,
        last: currentPrice,
        prevClose: prevClosePrice,
      };

      this.quoteCache.set(normalizedSymbol, quote);
      console.log(`Cache miss for ${normalizedSymbol}, fetched and cached`);
      return quote;
    } catch (error: any) {
      console.error(`Polygon quote error for ${normalizedSymbol}:`, error);
      throw new Error(`Failed to fetch quote for ${normalizedSymbol}: ${error.message}`);
    }
  }

  async getBatchQuotes(symbols: string[]): Promise<Record<string, PolygonQuote>> {
    const normalizedSymbols = symbols.map(s => s.toUpperCase());
    
    const cached = this.quoteCache.getBatch(normalizedSymbols);
    if (cached) {
      console.log(`Cache hit for batch: ${normalizedSymbols.join(', ')}`);
      return cached;
    }

    try {
      const quotes: Record<string, PolygonQuote> = {};
      
      const results = await Promise.allSettled(
        normalizedSymbols.map(symbol => this.getQuote(symbol))
      );

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          quotes[normalizedSymbols[index]] = result.value;
        } else {
          console.warn(`Failed to fetch quote for ${normalizedSymbols[index]}:`, result.reason);
        }
      });

      this.quoteCache.setBatch(normalizedSymbols, quotes);
      console.log(`Cache miss for batch, fetched and cached ${Object.keys(quotes).length} quotes`);
      return quotes;
    } catch (error) {
      console.error("Polygon batch quotes error:", error);
      throw error;
    }
  }

  async getBars(symbol: string, timeRange: string): Promise<PolygonBar[]> {
    try {
      const { from, to, timespan, multiplier } = this.getTimeRangeParams(timeRange);

      const data = await this.request<any>(
        `/v2/aggs/ticker/${symbol}/range/${multiplier}/${timespan}/${from}/${to}`,
        { adjusted: true, sort: "asc", limit: 50000 }
      );

      if (!data.results || !Array.isArray(data.results)) {
        return [];
      }

      return data.results.map((bar: any) => ({
        timestamp: new Date(bar.t).toISOString(),
        open: bar.o,
        high: bar.h,
        low: bar.l,
        close: bar.c,
        volume: bar.v,
      }));
    } catch (error: any) {
      console.error(`Polygon bars error for ${symbol}:`, error);
      throw new Error(`Failed to fetch chart data for ${symbol}: ${error.message}`);
    }
  }

  async getNews(symbol: string, limit: number = 10): Promise<PolygonNews[]> {
    try {
      const data = await this.request<any>("/v2/reference/news", {
        ticker: symbol,
        limit,
        sort: "published_utc",
        order: "desc",
      });

      if (!data.results || !Array.isArray(data.results)) {
        return [];
      }

      return data.results.map((article: any) => ({
        title: article.title,
        summary: article.description || article.title,
        source: article.publisher?.name || "Unknown",
        published_at: article.published_utc,
        url: article.article_url,
        image_url: article.image_url,
      }));
    } catch (error) {
      console.error(`Polygon news error for ${symbol}:`, error);
      return [];
    }
  }

  private getTimeRangeParams(timeRange: string): {
    from: string;
    to: string;
    timespan: string;
    multiplier: number;
  } {
    const now = new Date();
    const toDate = now.toISOString().split("T")[0];
    let fromDate: string;
    let timespan: string;
    let multiplier: number;

    switch (timeRange) {
      case "1D":
        fromDate = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "minute";
        multiplier = 5;
        break;
      case "5D":
        fromDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "minute";
        multiplier = 15;
        break;
      case "1M":
        fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "hour";
        multiplier = 1;
        break;
      case "6M":
        fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "day";
        multiplier = 1;
        break;
      case "1Y":
        fromDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "day";
        multiplier = 1;
        break;
      case "MAX":
        fromDate = new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "week";
        multiplier = 1;
        break;
      default:
        fromDate = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        timespan = "minute";
        multiplier = 5;
    }

    return { from: fromDate, to: toDate, timespan, multiplier };
  }
}

let cachedPolygonClient: PolygonClient | null | undefined = undefined;

export function createPolygonClient(): PolygonClient | null {
  if (cachedPolygonClient !== undefined) {
    return cachedPolygonClient;
  }

  const apiKey = process.env.POLYGON_API_KEY;
  
  if (!apiKey) {
    console.warn("POLYGON_API_KEY not found, market data features will use mock data");
    cachedPolygonClient = null;
    return null;
  }

  cachedPolygonClient = new PolygonClient(apiKey);
  console.log("Created shared Polygon client instance with caching");
  return cachedPolygonClient;
}
