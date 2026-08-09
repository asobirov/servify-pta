import { Link } from "@tanstack/react-router";

import { PRIMARY_NAV } from "./nav-config";

export function BottomNav() {
  return (
    <nav className="shrink-0 border-border border-t bg-background/95 backdrop-blur-xl md:hidden">
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {PRIMARY_NAV.map(({ to, label, icon: Icon, exact }) => (
          <Link
            activeOptions={{ exact: Boolean(exact) }}
            activeProps={{ "data-active": "true" }}
            className="group flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-muted-foreground data-[active=true]:text-primary"
            key={to}
            to={to}
          >
            <Icon className="size-5" />
            <span className="font-medium text-[11px]">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
