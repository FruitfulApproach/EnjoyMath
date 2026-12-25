// The few things of the C library that mm0-c uses when built with -D BARE, for WebAssembly.
#pragma once
#include <stddef.h>
#include <stdbool.h>
typedef long ssize_t;
#define STDIN_FILENO 0
#define STDERR_FILENO 2
ssize_t read(int fd, void* buf, size_t n);
_Noreturn void exit(int code);
int memcmp(const void* a, const void* b, size_t n);
void* memcpy(void* d, const void* s, size_t n);
void* memset(void* d, int c, size_t n);
size_t strlen(const char* s);
