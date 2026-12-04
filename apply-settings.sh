#!/bin/sh
set -eu

admin="${ADMIN_EMAIL:-sign@tungstenmedia.co.uk}"
details='Tungsten Media Ltd
Unit 7 Armley Nano Park, Pickering Street, Leeds, LS12 2BJ
Registered in England and Wales, company number 11817078'

colours='{"background":"#040507","foreground":"#f4efe5","muted":"#141720","mutedForeground":"#a8a49c","border":"#262c36","input":"#262c36","primary":"#f57d20","primaryForeground":"#101216","ring":"#f57d20","accent":"#2d1c12","accentForeground":"#f4efe5"}'

docker exec -i "${SIGNING_DB_CONTAINER:-documenso-db-1}" psql -U documenso -d documenso -v ON_ERROR_STOP=1 -q \
	-v details="$details" -v colours="$colours" -v admin="$admin" <<'SQL'
BEGIN;
UPDATE "OrganisationGlobalSettings" SET
	"brandingEnabled" = true,
	"brandingLogo" = '',
	"brandingUrl" = 'https://tungstenmedia.co.uk',
	"brandingCompanyDetails" = :'details',
	"brandingColors" = :'colours'::jsonb,
	"emailReplyTo" = 'sign@tungstenmedia.co.uk';
UPDATE "TeamGlobalSettings" SET "brandingEnabled" = NULL, "brandingLogo" = NULL, "brandingUrl" = NULL,
	"brandingCompanyDetails" = NULL, "brandingColors" = NULL;
UPDATE "OrganisationClaim" SET flags = flags || '{"hidePoweredBy": true, "allowCustomBranding": true}';
UPDATE "SubscriptionClaim" SET flags = flags || '{"hidePoweredBy": true, "allowCustomBranding": true}' WHERE id = 'free';
UPDATE "Organisation" o SET name = 'Tungsten Media' FROM "User" u WHERE o."ownerUserId" = u.id AND u.email = :'admin';
UPDATE "Team" t SET name = 'Tungsten Media' FROM "Organisation" o, "User" u
	WHERE t."organisationId" = o.id AND o."ownerUserId" = u.id AND u.email = :'admin';
COMMIT;
SQL
echo "Obsidian Glass branding settings applied."
