import { BriefcaseBusiness, House, Search, ShieldCheck, type LucideIcon } from "lucide-react";

export interface NavItem {
  exact?: boolean;
  icon: LucideIcon;
  label: string;
  to: "/" | "/marketplace" | "/operations" | "/trust";
}

export const PRIMARY_NAV: readonly NavItem[] = [
  { to: "/", label: "Home", icon: House, exact: true },
  { to: "/marketplace", label: "Services", icon: Search },
  { to: "/operations", label: "Business", icon: BriefcaseBusiness },
  { to: "/trust", label: "Trust", icon: ShieldCheck },
];
