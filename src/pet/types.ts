import type { Rig } from "../three/animator";

export type Anim =
  | "idle"
  | "walk"
  | "run"
  | "sit"
  | "sleep"
  | "jump"
  | "fall"
  | "drag"
  | "happy"
  | "sad"
  | "crouch"
  | "climb"
  | "hang"
  | "talk";

export const ANIMS: Anim[] = ["idle", "walk", "run", "sit", "sleep", "jump", "fall", "drag", "happy", "sad", "crouch", "climb", "hang", "talk"];

export type Group = "cat" | "dog" | "fantasy" | "bird" | "robot";

export interface PetDef {
  id: string;
  name: string;
  group: Group;
  desc: string;
  lines: string[];
  build(): Rig;
}
