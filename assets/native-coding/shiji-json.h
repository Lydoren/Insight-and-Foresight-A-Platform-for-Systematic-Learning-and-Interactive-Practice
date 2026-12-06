#ifndef SHIJI_JSON_H
#define SHIJI_JSON_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct Json Json;

/* Input and child views are borrowed. They remain valid during solve. */
const Json *json_get(const Json *object, const char *key);
const Json *json_at(const Json *array, size_t index);
size_t json_size(const Json *value);
/* An integer token within int64_t, or 0 for an absent or incompatible value. */
int64_t json_integer(const Json *value);
/* A finite JSON number as double, or 0 for an absent or incompatible value. */
double json_real(const Json *value);
/* A JSON true is 1. False, a missing value or a different type is 0. */
int json_boolean_value(const Json *value);
/* Only an explicit JSON null is 1. A missing value is 0. */
int json_is_null(const Json *value);
/* String views are UTF-8. Use the byte count to retain an embedded NUL. */
const char *json_string(const Json *value);
size_t json_string_size(const Json *value);

/* Constructors return owned values, or NULL on failure. */
Json *json_number(int64_t value);
Json *json_text(const char *value);
/* Copies UTF-8 bytes and can preserve an embedded NUL. */
Json *json_text_n(const char *value, size_t bytes);
Json *json_boolean(int value);
Json *json_null(void);
Json *json_object(void);
Json *json_array(void);

/* Insertion returns 1 after taking ownership. On failure, the caller still
 * owns the value. Setting an existing key releases its former value.
 */
int json_set(Json *object, const char *key, Json *value);
int json_add(Json *array, Json *value);
void json_free(Json *value);

/* Return a newly constructed JSON value. json_null() is a valid result. */
Json *solve(const Json *input);

#ifdef __cplusplus
}
#endif

#endif
