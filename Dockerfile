# Documenso v2.21.1 with Tungsten Media Obsidian Glass branding (AGPL-3.0).
# Build context: /opt/stacks/documenso/brand
FROM documenso/documenso@sha256:41a69062febc915d1508b87be8c5bbe72ecd3c49232ddcd983490f5f7832f053
USER root
COPY src /tungsten/src
COPY assets /tungsten/assets
COPY fonts /tungsten/fonts
COPY obsidian.css /tungsten/obsidian.css
COPY patch.mjs /tungsten/patch.mjs
RUN node /tungsten/patch.mjs && chown -R nodejs:nodejs /app/apps/remix/build /app/apps/remix/public
USER nodejs
