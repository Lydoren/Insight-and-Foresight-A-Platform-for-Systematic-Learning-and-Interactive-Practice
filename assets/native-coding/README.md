# 拾迹原生代码练习

这个包保存下载时编辑器中的源码、题库用例和附加输入。先解压，再使用 Node.js 20 或更新版本从该目录运行下列命令。

```sh
node judge.mjs
```

## 安装所选语言的工具链

- Java 使用 JDK 17 或更新版本，`java` 和 `javac` 都需要在 `PATH` 中。
- C 需要支持 C17 的 GCC、Clang 或 MSVC。
- C++ 需要支持 C++17 的 G++、Clang++ 或 MSVC。
- Windows 上可以从 Visual Studio 的开发人员 PowerShell 运行。脚本也能用 `vswhere` 查找已安装的工具。自定义安装目录可通过 `SHIJI_VCVARS64` 指定 `vcvars64.bat`。

## 编辑与复测

编辑 `exercise.json` 的 `source` 所指文件，然后再次运行 `node judge.mjs`。保留函数签名，以便适配器提供输入。

### 三道整数题

| 语言 | 可编辑的文件 | 适配器调用的函数 |
| --- | --- | --- |
| Java | `Learner.java` | `Learner.solve(long[] values, long bound)`，返回 `long` |
| C | `learner.c` | `int64_t solve(const int64_t *values, int length, int64_t bound)` |
| C++ | `learner.cpp` | `std::int64_t solve(const std::vector<std::int64_t>& values, std::int64_t bound)` |

统计学习用时传入 `minutes`，第二个数值参数为 `0`。按门槛统计传入 `minutes` 和 `minMinutes`。传感器读数题传入 `readings` 和 `target`。`exercise.json` 保留网页的字段名，适配器将数组与目标传给你的函数。

### 结构化练习

适配器把每项用例的完整 JSON 传给函数。保留题目要求的字段、数组顺序和 `null` 值。对象字段顺序可以不同。序列化后的 UTF-8 JSON 结果最多 64 KiB，适配器末尾的换行不计入。调试信息写入标准错误，标准输出只留给适配器写入结果。

| 语言 | 可编辑的文件 | 适配器调用的函数 |
| --- | --- | --- |
| Java | `Learner.java` | `public static Json solve(Json input)` |
| C | `learner.c` | `Json *solve(const Json *input)`，包含 `shiji-json.h` |
| C++ | `learner.cpp` | `Json *solve(const Json *input)`，包含 `shiji-json.h` |

- Java 用 `get`、`at`、`size` 读取字段和数组，用 `asLong` 读取整数，用 `asDouble` 读取有限实数。字符串和布尔值可用 `asString`、`asBoolean` 读取。通过 `Json.object().put(...)`、`Json.array().add(...)` 构造结构。单个值用 `Json.number`、`Json.text`、`Json.bool`、`Json.nil()` 构造。
- C 与 C++ 用 `json_get`、`json_at`、`json_size` 读取结构，用 `json_integer` 读取整数，用 `json_real` 读取有限实数。`json_real` 支持小数和指数记法，缺失或不兼容的值返回 0。`json_boolean_value` 对 JSON 的 `true` 返回 1，其余返回 0。`json_is_null` 在值明确为 JSON 的 `null` 时返回 1，缺少字段时返回 0。`json_string` 和 `json_string_size` 提供 UTF-8 字符串及字节数。返回新建的 JSON 值。插入成功时，容器接管新值。输入及其子值由适配器管理。

## 查看报告

输出是 JSON，可用 `node judge.mjs > result.json` 留存。`passed` 表示有参考答案的用例全部通过。附加输入缺少参考答案时，该行标为 `ungraded`，并保留实际结果。编译、超时、运行或输出问题均会单独报告。

脚本会在本机编译并执行源码。请只运行自己编写或信任的源码。所有判题过程离线完成。
