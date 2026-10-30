#!/bin/sh
# Kept as a thin wrapper so the old entry point still starts the Node server.
exec node "$(dirname "$0")/server.js"
