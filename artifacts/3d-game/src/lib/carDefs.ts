import type { CarUpgrades } from "./economy";

export interface CarDef {
  id: string;
  name: string;
  tagline: string;
  price: number;
  baseMaxSpeed: number;
  baseAcceleration: number;
  baseTurnSpeed: number;
  bodyColor: string;
  glowColor: string;
  accentColor: string;
}

export const SPEED_PER_LEVEL = 2.5;
export const ACCEL_PER_LEVEL = 2.0;
export const HANDLING_PER_LEVEL = 0.12;

export const CARS: CarDef[] = [
  {
    id: "phantom-x1",
    name: "PHANTOM X1",
    tagline: "Balanced starter · Reliable on any track",
    price: 0,
    baseMaxSpeed: 32,
    baseAcceleration: 22,
    baseTurnSpeed: 2.2,
    bodyColor: "#0d0d1a",
    glowColor: "#00ffff",
    accentColor: "#00ffff",
  },
  {
    id: "neon-ghost",
    name: "NEON GHOST",
    tagline: "Blazing speed · Built for straights",
    price: 1500,
    baseMaxSpeed: 38,
    baseAcceleration: 25,
    baseTurnSpeed: 1.95,
    bodyColor: "#0d001a",
    glowColor: "#ff00ff",
    accentColor: "#ff00ff",
  },
  {
    id: "titan-void",
    name: "TITAN VOID",
    tagline: "Maximum power · Track destroyer",
    price: 4000,
    baseMaxSpeed: 45,
    baseAcceleration: 20,
    baseTurnSpeed: 1.85,
    bodyColor: "#1a0800",
    glowColor: "#ff8800",
    accentColor: "#ff8800",
  },
];

export function getCarById(id: string): CarDef {
  return CARS.find((c) => c.id === id) ?? CARS[0];
}

export function getEffectiveStats(car: CarDef, upgrades: CarUpgrades) {
  return {
    maxSpeed: car.baseMaxSpeed + upgrades.speed * SPEED_PER_LEVEL,
    acceleration: car.baseAcceleration + upgrades.acceleration * ACCEL_PER_LEVEL,
    turnSpeed: car.baseTurnSpeed + upgrades.handling * HANDLING_PER_LEVEL,
  };
}
