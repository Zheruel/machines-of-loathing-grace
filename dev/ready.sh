#!/bin/sh
# exits 0 once every source module compiles on the dev server (another agent may be mid-edit); gives up after ~20 s and names the broken file
cd "$(dirname "$0")/.."; for n in $(seq 1 20); do bad=$(find src -name '*.ts' | xargs -P 8 -I{} curl -s -m 5 -o /dev/null -w '%{http_code} {}\n' "http://localhost:5199/{}" | grep -v '^200'); [ -z "$bad" ] && exit 0; sleep 1; done; echo "BROKEN: $bad"; exit 1
