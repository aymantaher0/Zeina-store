#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Backup of the LIVE (cloud) Supabase database — READ ONLY, does NOT touch or
# change the live site in any way. It only downloads a copy.
#
# You must run this yourself because it needs your database password, which
# only you should type.
#
# Usage:
#   cd "<project root>"
#   bash backup/dump-cloud-db.sh
# ---------------------------------------------------------------------------
set -e

PROJECT_REF="dpiuhjbjswuynmywqdhc"
OUT_DIR="backup/db"
STAMP="$(date +%Y%m%d-%H%M)"

mkdir -p "$OUT_DIR"

echo "1/3  Logging in to the Supabase CLI (opens a browser)…"
npx supabase login

echo "2/3  Linking to your cloud project ($PROJECT_REF)…"
npx supabase link --project-ref "$PROJECT_REF"

echo "3/3  Dumping the cloud database (schema + data)…"
# Roles/permissions
npx supabase db dump --linked -f "$OUT_DIR/cloud-roles-$STAMP.sql" --role-only || true
# Structure (tables, functions, policies)
npx supabase db dump --linked -f "$OUT_DIR/cloud-schema-$STAMP.sql"
# The actual data (products, bundles, settings, …)
npx supabase db dump --linked -f "$OUT_DIR/cloud-data-$STAMP.sql" --data-only

echo
echo "DONE ✅  Backup files written to $OUT_DIR :"
ls -lh "$OUT_DIR"/cloud-*-"$STAMP".sql
echo
echo "Keep these files safe. To restore later you can run them against a new"
echo "Supabase project or a self-hosted Postgres, schema first then data."
