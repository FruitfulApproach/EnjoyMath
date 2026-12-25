#!/bin/sh
# Rebuilds assets/wasm/mm0-c.wasm (needs clang and wasm-ld). The built file is committed.
d="$(dirname "$0")"
clang --target=wasm32 -O2 -nostdlib -ffreestanding -fno-builtin -w -isystem "$d/wasm" -I"$d/wasm" -DBARE \
  -DSTORE_SIZE='(1<<22)' -DINPUT_SIZE='(1<<20)' -DTHM_TRIE_SIZE='(1<<16)' -DTERM_TRIE_SIZE='(1<<14)' -DTOKEN_TRIE_SIZE='(1<<14)' \
  -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=1048576 -o "$d/../../assets/wasm/mm0-c.wasm" "$d/wasm/main.c"
