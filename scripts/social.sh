#!/usr/bin/env bash
# Social posts on this computer only: local database, seven local course servers, admin dashboard.
# Open http://localhost:3060 > Social posts (or /social.html). Ctrl+C stops everything it started.
set -euo pipefail
UI="$(cd "$(dirname "$0")/.." && pwd)"; BE="$UI/../be"
docker start emt-dev-mongo >/dev/null
KEY=local-social
ENVFILE="$UI/.env.social.local"
{
  echo "POST_MONGODB_URL=mongodb://127.0.0.1:27019/entrancemocktest_web"
  echo "POST_SOCIAL_KEY=$KEY"
  p=8061; for app in NEET JEEMAINS JEEADVANCED MHTCETPCM MHTCETPCB MPSCGS POLICEBHARTI; do echo "SOCIAL_BASE_$app=http://127.0.0.1:$p"; p=$((p+1)); done
} > "$ENVFILE"
pids=()
trap 'kill "${pids[@]}" 2>/dev/null || true' EXIT
p=8061
for db in neet jee-mains jee-advanced mht-cet-pcm mht-cet-pcb mpsc-gs police-bharti; do
  (cd "$BE" && MONGODB_URL=mongodb://127.0.0.1:27019 DATABASE_NAME=$db SOCIAL_POST_KEY=$KEY PYTHONPATH=. exec venv/bin/python "$UI/scripts/run_local_be.py" $p) &
  pids+=($!); p=$((p+1))
done
cd "$UI" && npx vite --port 3060 --strictPort &
pids+=($!)
wait
