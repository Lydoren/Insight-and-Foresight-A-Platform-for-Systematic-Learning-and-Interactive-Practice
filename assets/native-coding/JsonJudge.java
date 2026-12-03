import java.io.IOException;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

public final class Judge {
    public static void main(String[] args) throws IOException {
        InputStreamReader input = new InputStreamReader(System.in, StandardCharsets.UTF_8);
        StringBuilder source = new StringBuilder();
        char[] buffer = new char[1024];
        for (int read; (read = input.read(buffer)) != -1;) {
            if (source.length() + read > 180024) {
                throw new IllegalArgumentException("JSON input is too long.");
            }
            source.append(buffer, 0, read);
        }
        Json result = Objects.requireNonNull(Learner.solve(Json.parse(source.toString())),
            "Return Json.nil() for a JSON null result.");
        System.out.println(result);
    }
}

final class Json {
    private enum Kind { NULL, BOOLEAN, NUMBER, STRING, ARRAY, OBJECT }

    private static final int MAX_DEPTH = 128;
    private static final String HEX = "0123456789abcdef";
    private static final Json NULL = new Json(Kind.NULL, null);

    private final Kind kind;
    private final Object value;

    private Json(Kind kind, Object value) {
        this.kind = kind;
        this.value = value;
    }

    public static Json nil() { return NULL; }
    public static Json bool(boolean value) { return new Json(Kind.BOOLEAN, value); }
    public static Json number(long value) { return new Json(Kind.NUMBER, Long.toString(value)); }
    public static Json number(double value) {
        if (!Double.isFinite(value)) throw new IllegalArgumentException("Expected a finite JSON number.");
        return new Json(Kind.NUMBER, Double.toString(value));
    }
    public static Json text(String value) { return new Json(Kind.STRING, Objects.requireNonNull(value)); }
    public static Json array() { return new Json(Kind.ARRAY, new ArrayList<Json>()); }
    public static Json object() { return new Json(Kind.OBJECT, new LinkedHashMap<String, Json>()); }

    public Json get(String key) { return fields().getOrDefault(key, NULL); }
    public Json at(int index) { return elements().get(index); }
    public int size() {
        if (kind == Kind.OBJECT) return fields().size();
        return elements().size();
    }
    public boolean isNull() { return kind == Kind.NULL; }
    public long asLong() { return Long.parseLong(numberText()); }
    public double asDouble() {
        String text = numberText();
        double number = Double.parseDouble(text);
        if (!Double.isFinite(number)) throw new IllegalArgumentException("Expected a finite JSON number.");
        return readSubnormal(text, number);
    }

    // TeaVM may underflow when parsing short scientific notation from JSON.stringify.
    private static double readSubnormal(String text, double fallback) {
        int marker = Math.max(text.indexOf('e'), text.indexOf('E'));
        if (marker < 0 || text.length() > 32 || text.length() - marker > 5) return fallback;
        int exponent = Integer.parseInt(text.substring(marker + 1));
        if (exponent < -324 || exponent > -308) return fallback;

        // Round in units of the smallest subnormal (2^-1074) before creating the bits.
        BigDecimal decimal = new BigDecimal(text);
        BigInteger unit = BigInteger.TEN.pow(decimal.scale());
        BigInteger[] parts = decimal.unscaledValue().abs().shiftLeft(1074).divideAndRemainder(unit);
        int half = parts[1].shiftLeft(1).compareTo(unit);
        BigInteger rounded = half > 0 || (half == 0 && parts[0].testBit(0))
            ? parts[0].add(BigInteger.ONE) : parts[0];
        if (rounded.bitLength() > 53 || rounded.longValue() > 0x0010000000000000L) return fallback;
        long sign = text.charAt(0) == '-' ? Long.MIN_VALUE : 0;
        return Double.longBitsToDouble(sign | rounded.longValue());
    }
    public String asString() {
        require(Kind.STRING);
        return (String) value;
    }
    public boolean asBoolean() {
        require(Kind.BOOLEAN);
        return (Boolean) value;
    }
    public Json put(String key, Json item) {
        fields().put(Objects.requireNonNull(key), Objects.requireNonNull(item));
        return this;
    }
    public Json add(Json item) {
        elements().add(Objects.requireNonNull(item));
        return this;
    }

    private void require(Kind expected) {
        if (kind != expected) throw new IllegalStateException("Expected JSON " + expected + ".");
    }

    private String numberText() {
        require(Kind.NUMBER);
        return (String) value;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Json> fields() {
        require(Kind.OBJECT);
        return (Map<String, Json>) value;
    }

    @SuppressWarnings("unchecked")
    private ArrayList<Json> elements() {
        require(Kind.ARRAY);
        return (ArrayList<Json>) value;
    }

    static Json parse(String source) {
        Parser parser = new Parser(source);
        Json value = parser.readValue(0);
        parser.skipSpace();
        if (parser.position != source.length()) throw parser.invalid();
        return value;
    }

    @Override
    public String toString() {
        StringBuilder output = new StringBuilder();
        write(output, 0);
        return output.toString();
    }

    private void write(StringBuilder output, int depth) {
        if (depth > MAX_DEPTH) throw new IllegalArgumentException("JSON nesting is too deep.");
        switch (kind) {
            case NULL -> output.append("null");
            case BOOLEAN, NUMBER -> output.append(value);
            case STRING -> writeString(output, asString());
            case ARRAY -> {
                output.append('[');
                for (int index = 0; index < size(); index++) {
                    if (index > 0) output.append(',');
                    at(index).write(output, depth + 1);
                }
                output.append(']');
            }
            case OBJECT -> {
                output.append('{');
                boolean first = true;
                for (Map.Entry<String, Json> field : fields().entrySet()) {
                    if (!first) output.append(',');
                    first = false;
                    writeString(output, field.getKey());
                    output.append(':');
                    field.getValue().write(output, depth + 1);
                }
                output.append('}');
            }
        }
    }

    private static void writeString(StringBuilder output, String text) {
        output.append('"');
        for (int index = 0; index < text.length(); index++) {
            char ch = text.charAt(index);
            if (ch == '"' || ch == '\\') {
                output.append('\\').append(ch);
            } else if (ch < 0x20 || ch >= 0x7f) {
                output.append("\\u");
                for (int shift = 12; shift >= 0; shift -= 4) {
                    output.append(HEX.charAt((ch >> shift) & 15));
                }
            } else {
                output.append(ch);
            }
        }
        output.append('"');
    }

    private static final class Parser {
        private final String source;
        private int position;

        Parser(String source) { this.source = source; }

        Json readValue(int depth) {
            skipSpace();
            if (depth > MAX_DEPTH || position == source.length()) throw invalid();
            return switch (source.charAt(position)) {
                case '{' -> readObject(depth + 1);
                case '[' -> readArray(depth + 1);
                case '"' -> text(readString());
                case 't' -> readLiteral("true", bool(true));
                case 'f' -> readLiteral("false", bool(false));
                case 'n' -> readLiteral("null", nil());
                default -> readNumber();
            };
        }

        private Json readLiteral(String spelling, Json value) {
            if (!source.startsWith(spelling, position)) throw invalid();
            position += spelling.length();
            return value;
        }

        private Json readArray(int depth) {
            position++;
            Json result = array();
            skipSpace();
            if (take(']')) return result;
            do {
                result.add(readValue(depth));
                skipSpace();
            } while (take(','));
            expect(']');
            return result;
        }

        private Json readObject(int depth) {
            position++;
            Json result = object();
            skipSpace();
            if (take('}')) return result;
            do {
                skipSpace();
                String key = readString();
                if (result.fields().containsKey(key)) throw invalid();
                skipSpace();
                expect(':');
                result.put(key, readValue(depth));
                skipSpace();
            } while (take(','));
            expect('}');
            return result;
        }

        private Json readNumber() {
            int start = position;
            take('-');
            if (!take('0') && !readDigits()) throw invalid();
            if (take('.') && !readDigits()) throw invalid();
            if (take('e') || take('E')) {
                if (!take('+')) take('-');
                if (!readDigits()) throw invalid();
            }
            return new Json(Kind.NUMBER, source.substring(start, position));
        }

        private boolean readDigits() {
            int start = position;
            while (position < source.length()) {
                char ch = source.charAt(position);
                if (ch < '0' || ch > '9') break;
                position++;
            }
            return position > start;
        }

        private String readString() {
            expect('"');
            StringBuilder result = new StringBuilder();
            while (position < source.length()) {
                char ch = source.charAt(position++);
                if (ch == '"') return result.toString();
                if (ch < 0x20) throw invalid();
                result.append(ch == '\\' ? readEscape() : ch);
            }
            throw invalid();
        }

        private char readEscape() {
            if (position == source.length()) throw invalid();
            char ch = source.charAt(position++);
            return switch (ch) {
                case '"', '\\', '/' -> ch;
                case 'b' -> '\b';
                case 'f' -> '\f';
                case 'n' -> '\n';
                case 'r' -> '\r';
                case 't' -> '\t';
                case 'u' -> readHex();
                default -> throw invalid();
            };
        }

        private char readHex() {
            int value = 0;
            for (int index = 0; index < 4; index++) {
                if (position == source.length()) throw invalid();
                char ch = source.charAt(position++);
                if (ch >= 'A' && ch <= 'F') ch += 'a' - 'A';
                int digit = HEX.indexOf(ch);
                if (digit == -1) throw invalid();
                value = value * 16 + digit;
            }
            return (char) value;
        }

        private void skipSpace() {
            while (position < source.length()) {
                char ch = source.charAt(position);
                if (ch != ' ' && ch != '\t' && ch != '\r' && ch != '\n') return;
                position++;
            }
        }

        private boolean take(char ch) {
            if (position == source.length() || source.charAt(position) != ch) return false;
            position++;
            return true;
        }

        private void expect(char ch) {
            if (!take(ch)) throw invalid();
        }

        private IllegalArgumentException invalid() {
            return new IllegalArgumentException("Invalid JSON at character " + (position + 1) + ".");
        }
    }
}
