/**
 * Maps a route to the notification module whose alerts belong on that page.
 *
 * Mirrors Notification.MODULE_CHOICES in core/models.py — keep the two in step.
 * A page may claim more than one module where the user acts on both from the
 * same screen (Operations spans production and inventory).
 */
export const ROUTE_MODULES: Record<string, string[]> = {
  "/production": ["production"],
  "/projection": ["production"],
  "/inventory": ["inventory"],
  "/unit-setup": ["inventory"],
  "/traceability": ["inventory", "quality"],
  "/operations": ["production", "inventory"],
  "/procurement": ["procurement"],
  "/quality": ["quality"],
  "/sales": ["sales"],
  "/orders-from-email": ["sales"],
  "/logistics": ["logistics"],
  "/finance": ["finance"],
  "/maintenance": ["maintenance"],
  "/workforce": ["workforce"],
};

/** Human label per module, for the "no notifications" empty state. */
export const MODULE_LABELS: Record<string, string> = {
  production: "production",
  inventory: "inventory",
  sales: "sales",
  quality: "quality",
  procurement: "procurement",
  finance: "finance",
  maintenance: "maintenance",
  logistics: "logistics",
  workforce: "workforce",
  general: "general",
};

/**
 * Resolve a pathname to its modules.
 *
 * Returns null for pages with no module of their own — the dashboard, settings,
 * audit logs. Those show everything, since they are overview screens rather
 * than a place where one function does its work.
 */
export function modulesForRoute(pathname: string): string[] | null {
  return ROUTE_MODULES[pathname] ?? null;
}

/** The `?module=` query value for a route, or undefined to request everything. */
export function moduleParamForRoute(pathname: string): string | undefined {
  const modules = modulesForRoute(pathname);
  return modules ? modules.join(",") : undefined;
}
