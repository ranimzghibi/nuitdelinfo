import {
  Compass,
  Dices,
  Flag,
  Home,
  Megaphone,
  ShoppingBag,
  Trophy,
  UserRound,
  UsersRound,
  type LucideProps,
} from "lucide-react";
import type { NavIcon as NavIconName } from "@/config/nav";

const ICONS = {
  home: Home,
  explore: Compass,
  campaigns: Megaphone,
  groups: UsersRound,
  challenges: Trophy,
  gear: ShoppingBag,
  quest: Dices,
  me: UserRound,
} satisfies Record<NavIconName, unknown>;

export function NavIcon({ name, ...props }: { name: NavIconName } & LucideProps) {
  const Icon = ICONS[name] ?? Flag;
  return <Icon aria-hidden {...props} />;
}
