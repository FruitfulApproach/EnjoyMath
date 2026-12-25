// mm0-c as a WebAssembly module. The page writes the .mm0 text and the .mmb proof into memory and calls run().
// Returning from run() means verified; a failed check traps.
#include "../parser.c"


static u8 spec[1 << 20], proof[1 << 20] __attribute__((aligned(8)));
static size_t spec_len, spec_at;

int memcmp(const void* a, const void* b, size_t n) { const u8 *x = a, *y = b; for (; n; n--, x++, y++) if (*x != *y) return *x - *y; return 0; }
void* memcpy(void* d, const void* s, size_t n) { u8* x = d; const u8* y = s; while (n--) *x++ = *y++; return d; }
void* memset(void* d, int c, size_t n) { u8* x = d; while (n--) *x++ = (u8)c; return d; }
size_t strlen(const char* s) { size_t n = 0; while (s[n]) n++; return n; }
ssize_t read(int fd, void* buf, size_t n) { size_t left = spec_len - spec_at; if (n > left) n = left; memcpy(buf, spec + spec_at, n); spec_at += n; return (ssize_t)n; }
_Noreturn void exit(int code) { (void)code; __builtin_trap(); }

__attribute__((export_name("spec_buffer"))) u8* spec_buffer(void) { return spec; }
__attribute__((export_name("proof_buffer"))) u8* proof_buffer(void) { return proof; }
__attribute__((export_name("run"))) void run(size_t spec_length, size_t proof_length) {
  spec_len = spec_length; spec_at = 0;
  init_parser();
  verify(proof, proof_length);
}
