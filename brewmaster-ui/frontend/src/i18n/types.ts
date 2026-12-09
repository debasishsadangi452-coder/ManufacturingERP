import type { en } from './en';

/**
 * Widens the literal types produced by `as const` back to `string`/`number`,
 * while preserving the exact shape.
 *
 * Without this, `LandingContent` would demand that a Spanish translation equal
 * the English string character for character. With it, every locale must supply
 * the same keys and the same array shapes, but its own wording.
 */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends readonly (infer U)[]
        ? Widen<U>[]
        : { -readonly [K in keyof T]: Widen<T[K]> };

/**
 * The contract every locale file satisfies. Adding a key to `en.ts` breaks the
 * build until every other locale supplies it — which is the point: a missing
 * translation should never ship as a silently English string.
 */
export type LandingContent = Widen<typeof en>;

export type CampaignVariant = keyof LandingContent['campaigns'];
