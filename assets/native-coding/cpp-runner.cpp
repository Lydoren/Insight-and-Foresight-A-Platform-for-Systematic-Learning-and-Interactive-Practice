#include <cstdint>
#include <iostream>
#include <vector>

#if __cplusplus < 201703L
#error C++17 or newer is required
#endif

std::int64_t solve(const std::vector<std::int64_t>& readings, std::int64_t target);

int main() {
    int length;
    std::int64_t target;
    if (!(std::cin >> length >> target) || length < 0 || length > 10000) {
        std::cerr << "Invalid reading count or target\n";
        return 2;
    }

    std::vector<std::int64_t> readings(length);
    for (auto& reading : readings) {
        if (!(std::cin >> reading)) {
            std::cerr << "Invalid reading\n";
            return 2;
        }
    }
    std::cout << solve(readings, target) << '\n';
}
