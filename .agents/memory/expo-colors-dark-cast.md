---
name: Expo scaffold colors.ts dark-mode cast
description: Type error that appears in the default hooks/useColors.ts once a `dark` key is added to constants/colors.ts.
---

The Expo scaffold's `hooks/useColors.ts` reads the palette via:
`(colors as Record<string, typeof colors.light>).dark`.

While `constants/colors.ts` only has a `light` key (plus `radius`), this cast
type-checks. As soon as you add a `dark` key with the same shape as `light`,
TypeScript rejects the cast (TS2352: "may be a mistake ... radius is
incompatible with index signature") because the object literal type has a
`radius: number` sibling that doesn't fit the `Record<string, Palette>` shape.

**Why:** the scaffold's hook was written expecting light-only colors; the
`Record<string, ...>` cast is a shortcut that doesn't account for `radius`.

**How to apply:** when adding a `dark` palette to `constants/colors.ts` (very
common — nearly every non-trivial mobile build does this), change the cast to
`(colors as unknown as Record<string, typeof colors.light>).dark` in
`hooks/useColors.ts`. Do this proactively rather than waiting for `tsc` to
flag it.
