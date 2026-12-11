/*
 * Product and category icons. One library (Lucide) across the whole site, drawn with the same stroke so icons
 * match the UI icons in buttons and navigation. Add a name here before using it in catalog data.
 */
import {
  Axe, Bean, Beef, Bird, Carrot, Cherry, Citrus, Container, Droplets, Drumstick, Egg, Fish, FlaskConical, Flame, Ham,
  Leaf, LeafyGreen, Nut, Package, PackageOpen, PawPrint, Popcorn, Recycle, Shovel, ShoppingBasket, Slice, SprayCan, Sprout,
  Torus, Tractor, TreePalm, Apple, Wheat, type LucideIcon,
} from 'lucide-react';

export const icons = {
  axe: Axe, bean: Bean, beef: Beef, bird: Bird, carrot: Carrot, cherry: Cherry, citrus: Citrus, container: Container,
  droplets: Droplets, drumstick: Drumstick, egg: Egg, fish: Fish, flask: FlaskConical, flame: Flame, ham: Ham, leaf: Leaf,
  greens: LeafyGreen, nut: Nut, package: Package, 'package-open': PackageOpen, paw: PawPrint, corn: Popcorn, recycle: Recycle,
  shovel: Shovel, basket: ShoppingBasket, slice: Slice, sprayer: SprayCan, sprout: Sprout, onion: Torus, tractor: Tractor,
  palm: TreePalm, apple: Apple, wheat: Wheat,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function CatalogIcon({ name, size = 24, strokeWidth = 1.75, className }: { name: IconName; size?: number; strokeWidth?: number; className?: string }) {
  const Icon = icons[name] ?? Package;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden />;
}
