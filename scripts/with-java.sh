#!/bin/sh
# The Firebase emulators need Java 21+ (25+ from firebase-tools 16). Use a Homebrew openjdk when no Java is on PATH.
if ! java -version >/dev/null 2>&1; then
  for d in /opt/homebrew/opt/openjdk /opt/homebrew/opt/openjdk@25 /opt/homebrew/opt/openjdk@21 /usr/local/opt/openjdk /usr/local/opt/openjdk@21; do
    [ -x "$d/bin/java" ] && export PATH="$d/bin:$PATH" && break
  done
fi
exec "$@"
