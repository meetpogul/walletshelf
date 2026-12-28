import {
  BanknoteIcon,
  BriefcaseIcon,
  CarIcon,
  ClapperboardIcon,
  CoffeeIcon,
  DumbbellIcon,
  FuelIcon,
  GiftIcon,
  GraduationCapIcon,
  HeartPulseIcon,
  HouseIcon,
  LandmarkIcon,
  LaptopIcon,
  LightbulbIcon,
  type LucideIcon,
  PawPrintIcon,
  PercentIcon,
  PlaneIcon,
  ReceiptTextIcon,
  RepeatIcon,
  ScissorsIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ShoppingBasketIcon,
  SmartphoneIcon,
  TagIcon,
  TrendingUpIcon,
  Undo2Icon,
  UsersIcon,
  UtensilsIcon,
  WalletIcon,
  WifiIcon,
} from "lucide-react";

import {
  categoryIconKey,
  type CategoryIconKey,
} from "@/features/categories/domain/category-icons";
import { cn } from "@/lib/utils";

const ICONS: Record<CategoryIconKey, LucideIcon> = {
  business: BriefcaseIcon,
  care: ScissorsIcon,
  coffee: CoffeeIcon,
  education: GraduationCapIcon,
  emi: LandmarkIcon,
  entertainment: ClapperboardIcon,
  family: UsersIcon,
  fitness: DumbbellIcon,
  food: UtensilsIcon,
  freelance: LaptopIcon,
  fuel: FuelIcon,
  gifts: GiftIcon,
  groceries: ShoppingBasketIcon,
  health: HeartPulseIcon,
  home: HouseIcon,
  insurance: ShieldCheckIcon,
  interest: PercentIcon,
  internet: WifiIcon,
  investments: TrendingUpIcon,
  money: BanknoteIcon,
  other: TagIcon,
  pets: PawPrintIcon,
  phone: SmartphoneIcon,
  refunds: Undo2Icon,
  salary: WalletIcon,
  shopping: ShoppingBagIcon,
  subscriptions: RepeatIcon,
  taxes: ReceiptTextIcon,
  transport: CarIcon,
  travel: PlaneIcon,
  utilities: LightbulbIcon,
};

export function CategoryIcon({
  icon,
  name,
  className,
}: {
  icon?: string | null;
  name?: string;
  className?: string;
}) {
  const Icon = ICONS[categoryIconKey(icon, name)];

  return <Icon aria-hidden="true" className={cn("size-5", className)} />;
}
