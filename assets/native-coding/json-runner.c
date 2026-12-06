#include "shiji-json.h"

#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define JSON_BYTES_LIMIT 180024u
#define JSON_OUTPUT_LIMIT 65536u
#define JSON_DEPTH_LIMIT 64u

typedef enum Kind { NULL_VALUE, BOOL_VALUE, NUMBER_VALUE, STRING_VALUE, ARRAY_VALUE, OBJECT_VALUE } Kind;

typedef struct Text {
    char *bytes;
    size_t length;
} Text;

typedef struct Member {
    Text name;
    Json *value;
} Member;

struct Json {
    Kind kind;
    int borrowed;
    Json *parent;
    union {
        int boolean;
        Text text;
        struct { Json **items; size_t length, capacity; } array;
        struct { Member *items; size_t length, capacity; } object;
    } data;
};

typedef struct Parser {
    const unsigned char *bytes;
    size_t length, index;
} Parser;

typedef struct Buffer {
    char *bytes;
    size_t length, capacity;
} Buffer;

static Json *new_json(Kind kind) {
    Json *value = (Json *)calloc(1, sizeof(Json));
    if (value) value->kind = kind;
    return value;
}

static int copy_text(Text *dest, const char *text, size_t length) {
    if (length > JSON_BYTES_LIMIT) return 0;
    dest->bytes = (char *)malloc(length + 1);
    if (!dest->bytes) return 0;
    memcpy(dest->bytes, text, length);
    dest->bytes[length] = '\0';
    dest->length = length;
    return 1;
}

static void *grow(void *data, size_t *capacity, size_t required, size_t width) {
    if (required <= *capacity) return data;
    if (required > JSON_BYTES_LIMIT + 1) return NULL;
    size_t next = *capacity ? *capacity * 2 : 8;
    if (next < required) next = required;
    if (next > JSON_BYTES_LIMIT + 1) next = JSON_BYTES_LIMIT + 1;
    if (width > SIZE_MAX / next) return NULL;
    void *larger = realloc(data, width * next);
    if (larger) *capacity = next;
    return larger;
}

static size_t utf8_unit(const unsigned char *bytes, size_t available) {
    const unsigned char first = bytes[0];
    if (first < 0x80) return 1;
    size_t count;
    if (first >= 0xc2 && first <= 0xdf) count = 2;
    else if (first >= 0xe0 && first <= 0xef) count = 3;
    else if (first >= 0xf0 && first <= 0xf4) count = 4;
    else return 0;
    if (available < count) return 0;
    for (size_t i = 1; i < count; ++i) {
        if ((bytes[i] & 0xc0) != 0x80) return 0;
    }
    if ((first == 0xe0 && bytes[1] < 0xa0) || (first == 0xed && bytes[1] >= 0xa0)
        || (first == 0xf0 && bytes[1] < 0x90) || (first == 0xf4 && bytes[1] > 0x8f)) return 0;
    return count;
}

static Json *make_text(Kind kind, const char *text, size_t bytes) {
    Json *value = new_json(kind);
    if (!value) return NULL;
    if (copy_text(&value->data.text, text, bytes)) return value;
    free(value);
    return NULL;
}

Json *json_number(int64_t value) {
    char text[32];
    int size = snprintf(text, sizeof(text), "%" PRId64, value);
    return size > 0 ? make_text(NUMBER_VALUE, text, (size_t)size) : NULL;
}

Json *json_text_n(const char *value, size_t bytes) {
    if (!value || bytes > JSON_BYTES_LIMIT) return NULL;
    for (size_t i = 0; i < bytes;) {
        size_t width = utf8_unit((const unsigned char *)value + i, bytes - i);
        if (!width) return NULL;
        i += width;
    }
    return make_text(STRING_VALUE, value, bytes);
}

Json *json_text(const char *value) {
    return value ? json_text_n(value, strlen(value)) : NULL;
}

Json *json_boolean(int state) {
    Json *value = new_json(BOOL_VALUE);
    if (value) value->data.boolean = state != 0;
    return value;
}

Json *json_null(void) { return new_json(NULL_VALUE); }
Json *json_object(void) { return new_json(OBJECT_VALUE); }
Json *json_array(void) { return new_json(ARRAY_VALUE); }

static size_t member_index(const Json *object, const char *key, size_t length) {
    for (size_t i = 0; i < object->data.object.length; ++i) {
        const Text *name = &object->data.object.items[i].name;
        if (name->length == length && memcmp(name->bytes, key, length) == 0) return i;
    }
    return object->data.object.length;
}

const Json *json_get(const Json *object, const char *key) {
    if (!object || object->kind != OBJECT_VALUE || !key) return NULL;
    size_t index = member_index(object, key, strlen(key));
    return index < object->data.object.length ? object->data.object.items[index].value : NULL;
}

const Json *json_at(const Json *array, size_t index) {
    return array && array->kind == ARRAY_VALUE && index < array->data.array.length
        ? array->data.array.items[index] : NULL;
}

size_t json_size(const Json *value) {
    if (!value) return 0;
    if (value->kind == ARRAY_VALUE) return value->data.array.length;
    if (value->kind == OBJECT_VALUE) return value->data.object.length;
    return 0;
}

int64_t json_integer(const Json *value) {
    if (!value || value->kind != NUMBER_VALUE) return 0;
    char *end;
    errno = 0;
    intmax_t number = strtoimax(value->data.text.bytes, &end, 10);
    return !errno && !*end && number >= INT64_MIN && number <= INT64_MAX ? (int64_t)number : 0;
}

double json_real(const Json *value) {
    if (!value || value->kind != NUMBER_VALUE) return 0;
    char *end;
    const double number = strtod(value->data.text.bytes, &end);
    return !*end && isfinite(number) ? number : 0;
}

int json_boolean_value(const Json *value) {
    return value && value->kind == BOOL_VALUE && value->data.boolean;
}

int json_is_null(const Json *value) {
    return value && value->kind == NULL_VALUE;
}

const char *json_string(const Json *value) {
    return value && value->kind == STRING_VALUE ? value->data.text.bytes : NULL;
}

size_t json_string_size(const Json *value) {
    return value && value->kind == STRING_VALUE ? value->data.text.length : 0;
}

void json_free(Json *value) {
    if (value && (value->borrowed || value->parent)) return;
    while (value) {
        if (value->kind == ARRAY_VALUE && value->data.array.length) {
            value = value->data.array.items[--value->data.array.length];
            continue;
        }
        if (value->kind == OBJECT_VALUE && value->data.object.length) {
            Member *member = &value->data.object.items[--value->data.object.length];
            free(member->name.bytes);
            value = member->value;
            continue;
        }
        Json *parent = value->parent;
        if (value->kind == ARRAY_VALUE) free(value->data.array.items);
        if (value->kind == OBJECT_VALUE) free(value->data.object.items);
        if (value->kind == STRING_VALUE || value->kind == NUMBER_VALUE) free(value->data.text.bytes);
        free(value);
        value = parent;
    }
}

static int can_adopt(const Json *owner, const Json *value) {
    if (!value || value->borrowed || value->parent) return 0;
    for (const Json *ancestor = owner; ancestor; ancestor = ancestor->parent) {
        if (ancestor == value || ancestor->borrowed) return 0;
    }
    return 1;
}

int json_add(Json *array, Json *value) {
    if (!array || array->kind != ARRAY_VALUE || !can_adopt(array, value)) return 0;
    size_t length = array->data.array.length;
    Json **items = (Json **)grow(array->data.array.items, &array->data.array.capacity, length + 1, sizeof(Json *));
    if (!items) return 0;
    array->data.array.items = items;
    items[length] = value;
    array->data.array.length = length + 1;
    value->parent = array;
    return 1;
}

static int add_member(Json *object, Text name, Json *value) {
    size_t length = object->data.object.length;
    Member *items = (Member *)grow(object->data.object.items, &object->data.object.capacity, length + 1, sizeof(Member));
    if (!items) return 0;
    object->data.object.items = items;
    items[length].name = name;
    items[length].value = value;
    object->data.object.length = length + 1;
    value->parent = object;
    return 1;
}

int json_set(Json *object, const char *key, Json *value) {
    if (!object || object->kind != OBJECT_VALUE || !key || !can_adopt(object, value)) return 0;
    size_t length = strlen(key);
    for (size_t i = 0; i < length;) {
        size_t width = utf8_unit((const unsigned char *)key + i, length - i);
        if (!width) return 0;
        i += width;
    }
    size_t index = member_index(object, key, length);
    if (index < object->data.object.length) {
        Member *member = &object->data.object.items[index];
        member->value->parent = NULL;
        json_free(member->value);
        member->value = value;
        value->parent = object;
        return 1;
    }
    Text name;
    if (!copy_text(&name, key, length)) return 0;
    if (add_member(object, name, value)) return 1;
    free(name.bytes);
    return 0;
}

static unsigned char peek(const Parser *p) {
    return p->index < p->length ? p->bytes[p->index] : 0;
}

static int accept(Parser *p, unsigned char token) {
    if (p->index >= p->length || p->bytes[p->index] != token) return 0;
    ++p->index;
    return 1;
}

static void skip_space(Parser *p) {
    for (;;) {
        const unsigned char c = peek(p);
        if (c != ' ' && c != '\r' && c != '\n' && c != '\t') return;
        ++p->index;
    }
}

static int append(Buffer *buffer, const char *data, size_t length) {
    if (length > JSON_BYTES_LIMIT - buffer->length) return 0;
    char *bytes = (char *)grow(buffer->bytes, &buffer->capacity, buffer->length + length + 1, 1);
    if (!bytes) return 0;
    buffer->bytes = bytes;
    memcpy(bytes + buffer->length, data, length);
    buffer->length += length;
    bytes[buffer->length] = '\0';
    return 1;
}

static int read_hex(Parser *p, uint32_t *number) {
    *number = 0;
    for (unsigned i = 0; i < 4; ++i) {
        const unsigned char c = peek(p);
        int digit;
        if (c >= '0' && c <= '9') digit = c - '0';
        else if (c >= 'A' && c <= 'F') digit = c - 'A' + 10;
        else if (c >= 'a' && c <= 'f') digit = c - 'a' + 10;
        else return 0;
        *number = *number * 16 + (uint32_t)digit;
        ++p->index;
    }
    return 1;
}

static int unicode_escape(Parser *p, Buffer *out) {
    uint32_t scalar;
    if (!read_hex(p, &scalar)) return 0;
    if (scalar >= 0xd800 && scalar <= 0xdbff) {
        uint32_t low;
        if (!accept(p, '\\') || !accept(p, 'u') || !read_hex(p, &low) || low < 0xdc00 || low > 0xdfff) return 0;
        scalar = 0x10000 + (scalar - 0xd800) * 1024 + low - 0xdc00;
    } else if (scalar >= 0xdc00 && scalar <= 0xdfff) return 0;

    const uint32_t leader[] = {0, 0, 0xc0, 0xe0, 0xf0};
    size_t width = scalar < 0x80 ? 1 : scalar < 0x800 ? 2 : scalar < 0x10000 ? 3 : 4;
    unsigned char bytes[4];
    for (size_t i = width - 1; i > 0; --i) {
        bytes[i] = (unsigned char)(0x80 | (scalar & 0x3f));
        scalar >>= 6;
    }
    bytes[0] = (unsigned char)(leader[width] | scalar);
    return append(out, (const char *)bytes, width);
}

static int read_escape(Parser *p, Buffer *out) {
    if (p->index == p->length) return 0;
    char c = (char)p->bytes[p->index++];
    switch (c) {
        case '"': case '/': case '\\': break;
        case 'b': c = '\b'; break;
        case 'f': c = '\f'; break;
        case 'n': c = '\n'; break;
        case 'r': c = '\r'; break;
        case 't': c = '\t'; break;
        case 'u': return unicode_escape(p, out);
        default: return 0;
    }
    return append(out, &c, 1);
}

static int read_string(Parser *p, Text *text) {
    Buffer out = {NULL, 0, 0};
    if (!accept(p, '"')) return 0;
    while (p->index < p->length) {
        if (accept(p, '"')) {
            if (!out.bytes && !append(&out, "", 0)) return 0;
            text->bytes = out.bytes;
            text->length = out.length;
            return 1;
        }
        if (accept(p, '\\')) {
            if (!read_escape(p, &out)) break;
        } else {
            if (peek(p) < 0x20) break;
            size_t width = utf8_unit(p->bytes + p->index, p->length - p->index);
            if (!width || !append(&out, (const char *)p->bytes + p->index, width)) break;
            p->index += width;
        }
    }
    free(out.bytes);
    return 0;
}

static int digit(unsigned char c) { return c >= '0' && c <= '9'; }

static int read_digits(Parser *p) {
    size_t start = p->index;
    while (digit(peek(p))) ++p->index;
    return p->index != start;
}

static Json *read_number(Parser *p) {
    const size_t start = p->index;
    accept(p, '-');
    if (!accept(p, '0') && !read_digits(p)) return NULL;
    if (accept(p, '.') && !read_digits(p)) return NULL;
    if (accept(p, 'e') || accept(p, 'E')) {
        if (!accept(p, '+')) accept(p, '-');
        if (!read_digits(p)) return NULL;
    }
    return make_text(NUMBER_VALUE, (const char *)p->bytes + start, p->index - start);
}

static int read_word(Parser *p, const char *word) {
    size_t length = strlen(word);
    if (length > p->length - p->index || memcmp(p->bytes + p->index, word, length) != 0) return 0;
    p->index += length;
    return 1;
}

static Json *read_value(Parser *p, unsigned depth);

static Json *read_array(Parser *p, unsigned depth) {
    Json *array = json_array();
    if (!array) return NULL;
    skip_space(p);
    if (accept(p, ']')) return array;
    do {
        Json *item = read_value(p, depth + 1);
        if (!json_add(array, item)) {
            json_free(item);
            break;
        }
        skip_space(p);
        if (accept(p, ']')) return array;
    } while (accept(p, ','));
    json_free(array);
    return NULL;
}

static Json *read_object(Parser *p, unsigned depth) {
    Json *object = json_object();
    if (!object) return NULL;
    skip_space(p);
    if (accept(p, '}')) return object;
    do {
        Text name;
        skip_space(p);
        if (!read_string(p, &name)) break;
        skip_space(p);
        Json *item = accept(p, ':') ? read_value(p, depth + 1) : NULL;
        if (!item || member_index(object, name.bytes, name.length) < object->data.object.length || !add_member(object, name, item)) {
            free(name.bytes);
            json_free(item);
            break;
        }
        skip_space(p);
        if (accept(p, '}')) return object;
    } while (accept(p, ','));
    json_free(object);
    return NULL;
}

static Json *read_value(Parser *p, unsigned depth) {
    if (depth > JSON_DEPTH_LIMIT) return NULL;
    skip_space(p);
    if (accept(p, '[')) return read_array(p, depth);
    if (accept(p, '{')) return read_object(p, depth);
    if (peek(p) == '"') {
        Json *value = new_json(STRING_VALUE);
        if (!value || read_string(p, &value->data.text)) return value;
        json_free(value);
        return NULL;
    }
    if (read_word(p, "null")) return json_null();
    if (read_word(p, "true")) return json_boolean(1);
    if (read_word(p, "false")) return json_boolean(0);
    return digit(peek(p)) || peek(p) == '-' ? read_number(p) : NULL;
}

static int write_bytes(const char *bytes, size_t length, size_t *budget) {
    if (length > *budget || fwrite(bytes, 1, length, stdout) != length) return 0;
    *budget -= length;
    return 1;
}

static int write_string(Text text, size_t *budget) {
    const char hex[] = "0123456789abcdef";
    if (!write_bytes("\"", 1, budget)) return 0;
    for (size_t i = 0; i < text.length; ++i) {
        const unsigned char c = (unsigned char)text.bytes[i];
        if (c == '"' || c == '\\') {
            if (!write_bytes("\\", 1, budget) || !write_bytes(text.bytes + i, 1, budget)) return 0;
        } else if (c < 0x20) {
            const char escaped[] = {'\\', 'u', '0', '0', hex[c >> 4], hex[c & 15]};
            if (!write_bytes(escaped, 6, budget)) return 0;
        } else if (!write_bytes(text.bytes + i, 1, budget)) return 0;
    }
    return write_bytes("\"", 1, budget);
}

static int write_value(const Json *value, size_t *budget, unsigned depth) {
    if (depth > JSON_DEPTH_LIMIT) return 0;
    switch (value->kind) {
        case NULL_VALUE: return write_bytes("null", 4, budget);
        case BOOL_VALUE: return value->data.boolean ? write_bytes("true", 4, budget) : write_bytes("false", 5, budget);
        case NUMBER_VALUE: return write_bytes(value->data.text.bytes, value->data.text.length, budget);
        case STRING_VALUE: return write_string(value->data.text, budget);
        case ARRAY_VALUE:
            if (!write_bytes("[", 1, budget)) return 0;
            for (size_t i = 0; i < value->data.array.length; ++i) {
                if (i && !write_bytes(",", 1, budget)) return 0;
                if (!write_value(value->data.array.items[i], budget, depth + 1)) return 0;
            }
            return write_bytes("]", 1, budget);
        case OBJECT_VALUE:
            if (!write_bytes("{", 1, budget)) return 0;
            for (size_t i = 0; i < value->data.object.length; ++i) {
                const Member *member = &value->data.object.items[i];
                if (i && !write_bytes(",", 1, budget)) return 0;
                if (!write_string(member->name, budget) || !write_bytes(":", 1, budget)
                    || !write_value(member->value, budget, depth + 1)) return 0;
            }
            return write_bytes("}", 1, budget);
    }
    return 0;
}

int main(void) {
    unsigned char *buffer = (unsigned char *)malloc(JSON_BYTES_LIMIT + 1);
    if (!buffer) return 3;
    size_t length = fread(buffer, 1, JSON_BYTES_LIMIT + 1, stdin);
    if (ferror(stdin) || length > JSON_BYTES_LIMIT) {
        fputs("JSON input: cannot read bounded input.\n", stderr);
        free(buffer);
        return 2;
    }
    Parser parser = { buffer, length, 0 };
    Json *input = read_value(&parser, 0);
    skip_space(&parser);
    free(buffer);
    if (!input || parser.index != parser.length) {
        fprintf(stderr, "JSON input: invalid UTF-8 JSON at byte %zu.\n", parser.index);
        json_free(input);
        return 2;
    }

    input->borrowed = 1;
    Json *result = solve(input);
    input->borrowed = 0;
    size_t budget = JSON_OUTPUT_LIMIT;
    const int owned = result && result != input && !result->parent;
    int written = owned && write_value(result, &budget, 0) && puts("") != EOF;
    if (owned) json_free(result);
    json_free(input);
    if (!written) {
        fputs("JSON output: solve must return an owned JSON value within the size and depth limits.\n", stderr);
        return 3;
    }
    return 0;
}
