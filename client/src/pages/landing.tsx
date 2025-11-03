import { Button } from "@/components/ui/button";
import { TrendingUp, Shield, Zap, LineChart } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-background" />
        
        <div className="relative">
          {/* Navbar */}
          <nav className="border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-6 w-6 text-primary" />
                  <span className="text-xl font-bold">Nasdaq-Now</span>
                </div>
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-login"
                  >
                    Log In
                  </Button>
                  <Button
                    onClick={() => window.location.href = "/api/login"}
                    data-testid="button-get-started"
                  >
                    Get Started
                  </Button>
                </div>
              </div>
            </div>
          </nav>

          {/* Hero Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
            <div className="text-center space-y-8">
              <div className="space-y-4">
                <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
                  Simple Stock Trading
                  <span className="block text-primary mt-2">For NASDAQ Stocks</span>
                </h1>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                  Practice with paper trading, then go live when you're ready. 
                  Real-time quotes, advanced charts, and powerful risk management tools.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button
                  size="lg"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-start-paper-trading"
                  className="text-base h-12 px-8"
                >
                  Start Paper Trading
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  data-testid="button-learn-more"
                  className="text-base h-12 px-8"
                >
                  Learn More
                </Button>
              </div>

              <div className="flex items-center justify-center gap-8 text-sm text-muted-foreground pt-8">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>Secure & Regulated</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <span>Real-time Data</span>
                </div>
                <div className="flex items-center gap-2">
                  <LineChart className="h-4 w-4 text-primary" />
                  <span>Advanced Charts</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="space-y-4 p-6">
            <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Paper Trading</h3>
            <p className="text-muted-foreground">
              Practice trading with virtual money. Perfect your strategy risk-free before going live.
            </p>
          </div>

          <div className="space-y-4 p-6">
            <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
              <LineChart className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Real-time Charts</h3>
            <p className="text-muted-foreground">
              Advanced charting tools with multiple timeframes, technical indicators, and market insights.
            </p>
          </div>

          <div className="space-y-4 p-6">
            <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Risk Management</h3>
            <p className="text-muted-foreground">
              Built-in safeguards, PDT warnings, and comprehensive risk disclosures to keep you informed.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center text-sm text-muted-foreground space-y-2">
            <p className="font-medium">Not Investment Advice</p>
            <p>
              Trading involves risk. You may lose money. Nasdaq-Now is not a registered investment advisor.
              All trading decisions are your own responsibility.
            </p>
            <p className="pt-4">&copy; 2024 Nasdaq-Now. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
