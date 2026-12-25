import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export const inTauri = "__TAURI_INTERNALS__" in window;

export async function call<T = void>(cmd: string, args?: Record<string, unknown>): Promise<T | undefined> {
  if (!inTauri) return undefined;
  return invoke<T>(cmd, args);
}

export async function on<T>(event: string, fn: (payload: T) => void) {
  if (!inTauri) return;
  await listen<T>(event, (e) => fn(e.payload));
}

export interface Settings {
  pets: string[];
  scale: number;
  speed: number;
  claudeReact: boolean;
  quiet: boolean;
  breakMinutes: number;
  hidden: boolean;
  fps: number;
  explore: boolean;
  chatter: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  pets: ["cat-orange"],
  scale: 3,
  speed: 1,
  claudeReact: true,
  quiet: false,
  breakMinutes: 0,
  hidden: false,
  fps: 60,
  explore: true,
  chatter: true,
};
