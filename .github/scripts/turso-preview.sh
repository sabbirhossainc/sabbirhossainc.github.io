#!/usr/bin/env bash
# Creates or destroys the per-pull-request Turso database through the Turso
# Platform API (no CLI to install or log in).
#
#   turso-preview.sh create <name>   writes database_url and database_auth_token
#                                    to $GITHUB_OUTPUT (the token is masked in logs)
#   turso-preview.sh destroy <name>  deletes it; a missing database is fine
#
# Needs TURSO_API_TOKEN, TURSO_ORG (organisation or user slug) and, for create,
# TURSO_GROUP (default "default").
set -euo pipefail

api="https://api.turso.tech/v1/organizations/${TURSO_ORG:?TURSO_ORG is not set}"
auth=(-H "Authorization: Bearer ${TURSO_API_TOKEN:?TURSO_API_TOKEN is not set}")
action="${1:?usage: turso-preview.sh create|destroy <name>}"
name="${2:?database name}"

case "$name" in
  pr-[0-9]*) ;;
  *) echo "Refusing to touch '$name': preview databases are named pr-<number>." >&2; exit 2 ;;
esac

case "$action" in
  create)
    # Reuse the database when the PR is pushed again.
    status="$(curl -sS -o /tmp/db.json -w '%{http_code}' "${auth[@]}" "$api/databases/$name")"
    if [ "$status" = "404" ]; then
      curl -sSf "${auth[@]}" -H 'Content-Type: application/json' \
        -d "{\"name\":\"$name\",\"group\":\"${TURSO_GROUP:-default}\"}" \
        -o /tmp/db.json "$api/databases"
    elif [ "$status" != "200" ]; then
      echo "Turso answered $status looking up $name" >&2; cat /tmp/db.json >&2; exit 1
    fi
    host="$(jq -er '.database.Hostname' /tmp/db.json)"
    token="$(curl -sSf -X POST "${auth[@]}" "$api/databases/$name/auth/tokens?expiration=2w" | jq -er '.jwt')"
    echo "::add-mask::$token"
    {
      echo "database_url=libsql://$host"
      echo "database_auth_token=$token"
    } >> "${GITHUB_OUTPUT:-/dev/stdout}"
    ;;
  destroy)
    status="$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE "${auth[@]}" "$api/databases/$name")"
    case "$status" in
      200|404) echo "Preview database $name is gone ($status)." ;;
      *) echo "Turso answered $status deleting $name" >&2; exit 1 ;;
    esac
    ;;
  *) echo "unknown action '$action'" >&2; exit 2 ;;
esac
