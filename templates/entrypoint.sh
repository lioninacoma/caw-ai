#!/usr/bin/env bash
# Sets up the firewall as root, then drops all privileges for good. If the firewall fails, nothing runs.
set -euo pipefail
/usr/local/bin/caw-init-firewall
# On a Linux host the container user takes over the host user's ids (CAW_HOST_UID/GID from caw), so the bind-mounted agent folder
# is writable for both sides. Only plain numbers above 0; anything else keeps the image's ids.
if [[ "${CAW_HOST_UID:-}" =~ ^[1-9][0-9]*$ && "${CAW_HOST_GID:-}" =~ ^[1-9][0-9]*$ ]]; then
    if [ "$(id -g {{user}})" != "$CAW_HOST_GID" ]; then groupmod -o -g "$CAW_HOST_GID" "$(id -gn {{user}})"; fi
    if [ "$(id -u {{user}})" != "$CAW_HOST_UID" ]; then usermod -o -u "$CAW_HOST_UID" {{user}}; fi
fi
exec setpriv --reuid={{user}} --regid={{user}} --init-groups --inh-caps=-all --bounding-set=-all --no-new-privs \
    env HOME=/home/{{user}} USER={{user}} "$@"
