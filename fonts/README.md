# Fonts

Tungsten Media embeds its licensed Autospawn Sans webfont files (`AutospawnSans-Regular.ttf`, `AutospawnSans-RegularItalic.ttf`, `AutospawnSans-Medium.ttf`, `AutospawnSans-Semibold.ttf`, `AutospawnSans-Bold.ttf`) into this directory during internal image builds. Those third-party font binaries are proprietary and excluded from this public repository.

When this directory contains no `.ttf` files, `patch.mjs` builds cleanly and falls back to the system sans-serif stack (`-apple-system, BlinkMacSystemFont, sans-serif`).
