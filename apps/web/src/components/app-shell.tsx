import type { ReactNode } from "react";

import { useRouterState } from "@tanstack/react-router";

import { BottomNav } from "./bottom-nav";
import Header from "./header";

function isBare(pathname: string) {
  return pathname === "/login";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (isBare(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-svh flex-col bg-background">
      <Header />
      <main className="flex-1 overflow-y-auto">{children}</main>
      <BottomNav />
    </div>
  );
}
