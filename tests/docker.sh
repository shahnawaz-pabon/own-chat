#!/usr/bin/env bash
# Starts a built image the way docker-compose.yml does and checks what it serves.
# Usage: tests/docker.sh <image> [base path]
set -euo pipefail

image=$1
base=${2:-}
id=$(docker run -d --rm --read-only --tmpfs /tmp --cap-drop ALL \
  --security-opt no-new-privileges:true --health-interval 2s -p 127.0.0.1::8080 "$image")
trap 'docker stop -t 1 "$id" >/dev/null' EXIT
origin="http://$(docker port "$id" 8080/tcp | head -n 1)"

fail() {
  echo "FAIL: $1" >&2
  docker logs "$id" >&2
  exit 1
}

for _ in $(seq 30); do
  [ "$(docker inspect -f '{{.State.Health.Status}}' "$id")" = healthy ] && break
  sleep 0.5
done
[ "$(docker inspect -f '{{.State.Health.Status}}' "$id")" = healthy ] || fail "not healthy"
[ "$(docker exec "$id" id -u)" != 0 ] || fail "runs as root"

page=$(curl -fsS "$origin$base/")
grep -q '<title>Own Chat</title>' <<<"$page" || fail "wrong page"
script=$(grep -oE 'src="[^"]+\.js"' <<<"$page" | head -n 1 | cut -d'"' -f2)

for path in "$base/" "$script"; do
  headers=$(curl -fsS --compressed -D - -o /dev/null "$origin$path")
  for header in "x-frame-options: DENY" "x-content-type-options: nosniff" "content-encoding: gzip"; do
    grep -qi "$header" <<<"$headers" || fail "$path has no $header"
  done
done
grep -qi "max-age=31536000" <<<"$headers" || fail "scripts are not cached"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$origin$base/missing")" = 404 ] || fail "no 404"

echo "ok: $image$base"
