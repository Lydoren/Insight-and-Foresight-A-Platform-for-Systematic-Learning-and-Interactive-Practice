#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>

#if !defined(__STDC_VERSION__) || __STDC_VERSION__ < 201710L
#error C17 or newer is required
#endif

int64_t solve(const int64_t *readings, int length, int64_t target);

int main(void) {
    int length;
    int64_t target;
    if (scanf("%d %" SCNd64, &length, &target) != 2 || length < 0 || length > 10000) {
        fputs("Invalid reading count or target\n", stderr);
        return 2;
    }

    int64_t *readings = length ? malloc((size_t)length * sizeof(*readings)) : NULL;
    if (length && !readings) {
        fputs("Unable to allocate input\n", stderr);
        return 2;
    }
    for (int index = 0; index < length; index++) {
        if (scanf("%" SCNd64, &readings[index]) != 1) {
            fputs("Invalid reading\n", stderr);
            free(readings);
            return 2;
        }
    }
    printf("%" PRId64 "\n", solve(readings, length, target));
    free(readings);
    return 0;
}
