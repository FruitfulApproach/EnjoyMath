#!/bin/sh
gcc -O2 -o "${1:-mm0-c}" "$(dirname "$0")/main.c"
