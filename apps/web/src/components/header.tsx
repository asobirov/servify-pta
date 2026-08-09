import { Link } from "@tanstack/react-router";

import { ModeToggle } from "./mode-toggle";
import { PRIMARY_NAV } from "./nav-config";
import UserMenu from "./user-menu";

export default function Header() {
  return (
    <header className="shrink-0 border-border border-b bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link className="flex items-center gap-2" to="/">
            <span className="grid size-9 place-items-center rounded-xl bg-primary font-bold text-primary-foreground">
              S
            </span>
            <span className="font-display font-semibold text-foreground text-xl tracking-tight">
              Servify
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {PRIMARY_NAV.map(({ to, label, exact }) => (
              <Link
                activeOptions={{ exact: Boolean(exact) }}
                activeProps={{ className: "bg-secondary text-foreground" }}
                className="rounded-lg px-3 py-2 font-medium text-muted-foreground text-sm transition-colors hover:bg-secondary/60 hover:text-foreground"
                key={to}
                to={to}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1.5">
          <ModeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
