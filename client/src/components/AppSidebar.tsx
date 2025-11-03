import { Home, TrendingUp, FileText, Star, Bell, Settings as SettingsIcon } from "lucide-react";
import { useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { ModeBadge } from "@/components/ModeBadge";
import { SymbolSearch } from "@/components/SymbolSearch";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
    testId: "nav-dashboard",
  },
  {
    title: "Positions",
    url: "/",
    icon: TrendingUp,
    testId: "nav-positions",
  },
  {
    title: "Watchlists",
    url: "/watchlists",
    icon: Star,
    testId: "nav-watchlists",
  },
  {
    title: "Alerts",
    url: "/alerts",
    icon: Bell,
    testId: "nav-alerts",
  },
  {
    title: "Activity",
    url: "/activity",
    icon: FileText,
    testId: "nav-activity",
  },
  {
    title: "Settings",
    url: "/settings",
    icon: SettingsIcon,
    testId: "nav-settings",
  },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold">Nasdaq-Now</span>
          </div>
          <ModeBadge mode="PAPER" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Search</SidebarGroupLabel>
          <SidebarGroupContent className="px-2">
            <SymbolSearch placeholder="Search symbols..." />
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={item.testId}
                  >
                    <a href={item.url} onClick={(e) => {
                      e.preventDefault();
                      setLocation(item.url);
                    }}>
                      <item.icon className="h-5 w-5" />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="text-xs text-muted-foreground text-center space-y-1">
          <p>Not investment advice</p>
          <p>Trading involves risk</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
