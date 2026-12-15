import type { CSSProperties } from "react";

/** Eng uzun ismning harf soni (`--len`) — telefonda ism o'lchami shunga qarab kichrayadi. */
export function nameLength(names: { groomName: string; brideName: string }): CSSProperties {
  return { "--len": Math.max(names.groomName.length, names.brideName.length, 1) } as CSSProperties;
}
