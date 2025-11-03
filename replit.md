# Nasdaq-Now Trading Platform

## Overview

Nasdaq-Now is a full-stack stock trading platform that enables users to trade NASDAQ stocks through both paper (simulated) and live trading modes via Alpaca Markets integration. The application provides real-time market data, advanced charting, order management, watchlists, price alerts, and comprehensive portfolio tracking. Built with a modern React frontend and Node.js/Express backend, it emphasizes security, user experience, and production-ready architecture.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR (Hot Module Replacement)
- React Router (via wouter) for client-side routing
- Path aliases configured for clean imports (`@/`, `@shared/`, `@assets/`)

**UI Component System**
- shadcn/ui component library (New York style variant) for consistent, accessible UI components
- Radix UI primitives for headless, accessible component foundations
- TailwindCSS for utility-first styling with custom design tokens
- Custom CSS variables for theme support (light/dark modes)
- Typography system using Inter for UI text and JetBrains Mono for numerical data

**State Management**
- TanStack Query (React Query) for server state management, caching, and data synchronization
- Query client configured with credentials for authenticated requests
- Custom hooks pattern for auth state (`useAuth`), theme preferences (`useTheme`), and debouncing

**Design System Principles**
- Clarity over decoration with functional elements only
- Visual hierarchy through size and weight variations
- Consistent information density across similar data types
- Progressive disclosure to prevent overwhelming users
- Tabular numbers for proper alignment of financial data

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for the REST API
- Session-based authentication with HTTP-only secure cookies
- Request logging middleware with performance tracking
- JSON body parsing with raw body access for webhooks (Stripe integration)

**Authentication & Authorization**
- Replit Auth integration via OpenID Connect (OIDC) using Passport.js strategy
- Session storage in PostgreSQL via `connect-pg-simple`
- `isAuthenticated` middleware for protected routes
- User profile management with theme preferences and subscription data

**API Design**
- RESTful endpoints organized by domain:
  - `/api/auth/*` - Authentication and user management
  - `/api/broker/*` - Trading account, positions, orders (Alpaca integration)
  - `/api/market/*` - Market data, quotes, charts, symbol search
  - `/api/watchlists/*` - Watchlist CRUD operations
  - `/api/alerts/*` - Price alert management
  - `/api/activities/*` - Trading activity history
- Zod schema validation for request/response validation
- Error handling with structured error responses

**Storage Layer**
- Abstracted storage interface (`IStorage`) for database operations
- Repository pattern separating data access from business logic
- Support for users, brokerage profiles, positions, orders, watchlists, alerts, activities, and portfolio snapshots

### Data Storage

**Database**
- PostgreSQL as the primary database
- Neon Serverless driver (`@neondatabase/serverless`) with WebSocket support
- Drizzle ORM for type-safe database queries and migrations
- Schema defined in shared module for client/server type consistency

**Schema Design**
- `sessions` table for Express session storage with expiration indexing
- `users` table with OAuth profile data, Stripe subscription tracking, and user preferences
- `brokerage_profiles` table for trading account state (cash, equity, buying power, P/L)
- `positions` table tracking current holdings per user/symbol
- `orders` table with full order lifecycle tracking (pending, filled, canceled, rejected)
- `watchlists` and `watchlist_items` for user-defined symbol lists
- `alerts` table for price/percentage change notifications
- `activities` table for comprehensive trading history
- `portfolio_snapshots` table for historical portfolio value tracking
- Foreign key relationships with cascade deletes for data integrity

**Migration Strategy**
- Drizzle Kit for schema migrations
- Migration files stored in `/migrations` directory
- `db:push` npm script for applying schema changes

### External Dependencies

**Trading & Market Data**
- Alpaca Markets API - Primary brokerage for both paper and live trading accounts, providing order execution, position management, account data, and portfolio history
- Polygon.io - Real-time and historical market data including Level 1 quotes, price aggregates, and financial news
- IEX Cloud - Fallback market data provider
- Finnhub - Alternative news data source

**Payment Processing**
- Stripe - Subscription management and payment processing
- Stripe React components (`@stripe/react-stripe-js`, `@stripe/stripe-js`) for payment UI
- User accounts store `stripeCustomerId`, `stripeSubscriptionId`, and subscription tier/status

**Authentication**
- Replit Auth (OpenID Connect) - Primary authentication provider
- Supports OAuth flows and session management
- User profile data synced from OIDC claims

**Charting & Visualization**
- Recharts - Declarative charting library for stock price charts and portfolio graphs
- Support for multiple timeframes (1D, 5D, 1M, 6M, 1Y, MAX)
- Area charts for price trends with positive/negative color coding

**Real-time Communication**
- WebSocket support via `ws` package for live quote updates
- Planned WebSocketServer integration for pushing order fills and alerts

**Background Jobs & Caching**
- BullMQ with Redis - Planned for background job processing (price alerts, news polling, compliance logs)
- Redis - Planned for quote caching and rate limiting

**Development Tools**
- Replit-specific plugins for development environment integration
- Runtime error overlay for debugging
- Cartographer for code navigation
- Development banner for Replit environment awareness

**Email & Notifications**
- Planned integrations: SendGrid or Mailgun for transactional emails and OTP delivery

**Monitoring & Error Tracking**
- Pino logger - Structured logging (planned)
- Sentry SDK - Error tracking and crash reporting (planned)

**Banking & Deposits**
- Plaid - Sandbox integration for simulating bank account linking (planned for paper trading)
- Live mode uses broker wire/ACH instructions without direct custody