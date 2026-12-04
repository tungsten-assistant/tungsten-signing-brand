# Tungsten Media Signing Server Branding Overlay (AGPL-3.0)

This repository contains the complete Corresponding Source modifications applied by Tungsten Media Ltd on top of upstream [Documenso](https://github.com/documenso/documenso) `v2.21.1` (`docker.io/documenso/documenso@sha256:41a69062febc915d1508b87be8c5bbe72ecd3c49232ddcd983490f5f7832f053`) for `https://sign.tungstenmedia.co.uk`.

## Contents

- `Dockerfile`: Layers Tungsten Media branding and Obsidian Glass CSS onto the pinned upstream Documenso `v2.21.1` image.
- `patch.mjs`: Build-time script that replaces logos, names, metadata, and stylesheets cleanly.
- `obsidian.css`: Obsidian optical-glass theme and 12 Principles of Animation motion rules matching `https://tools.tungstenmedia.co.uk`.
- `apply-settings.sh`: Applies organisation branding flags and colours in Postgres.
- `src/` and `assets/`: Tungsten Media SVG wordmarks and raster icons.

## Licence

This overlay is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0), matching upstream Documenso.
