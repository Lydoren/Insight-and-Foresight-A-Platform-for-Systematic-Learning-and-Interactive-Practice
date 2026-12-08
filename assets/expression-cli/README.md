# 拾迹表达式编译器

解压后从同一目录运行以下命令。需要 Node.js 20 或更新版本，无需安装依赖。

```sh
node compile.mjs --file case.json
node --test
```

`case.json` 保存下载时的源表达式和变量初值。测试会运行自带的 `fixtures/expectations.json` 和网页验收区保存的 `fixtures/learner-cases.json`。自写用例要求折叠前、折叠后都符合手写预期，包括 `-0` 或指定的诊断阶段。可以继续修改 `case.json` 单独运行新输入。

```json
{ "source": "2 + 3 * q", "bindings": "q=4" }
```

`source` 填写表达式，支持整数、变量、括号和 `+`、`-`、`*`、`/`。`bindings` 填写变量绑定，例如 `q=4, d=3`，没有变量时填空字符串。终端输出 JSON，可通过 `node compile.mjs --file case.json > report.json` 留存结果。

- `tokens` 列出词法单元。`ast` 是原语法树，`foldedAst` 是折叠常量后的语法树。
- `variants.raw` 和 `variants.folded` 都有指令、逐步栈状态和结果。`2 + 3 * 4` 的结果为 `14`，指令数从 `5` 减到 `1`。加括号得到 `(2 + 3) * 4` 时，结果为 `20`。
- `diagnostic` 给出阶段和消息。语言或绑定错误的 `start`、`end` 为从零开始的 UTF-16 半开区间。执行成功退出码为 `0`，诊断为 `1`，命令、读取或 JSON 输入错误为 `2`。

## 增加一条可复查的规则

1. 在 `fixtures/expectations.json` 新增一条 `source` 为 `8 % 3` 的案例，预期结果为 `2`，`instructions` 写 `[3, 1]`。运行 `node --test`，观察词法测试失败。
2. 打开 `expression-compiler.mjs`。让词法规则识别 `%`，在 `precedence` 中让它和乘除同级，将 `%` 映射到一条新的 `MOD` 指令。
3. 为 `arithmetic` 添加 `MOD` 分支。先检查右操作数是否为零，再用 `%` 求余。原指令和折叠指令共用这套运算。
4. 添加 `8 % d`、`d=0` 的诊断案例，预期 `["runtime", 0, 5]`。再运行测试，用一条带变量的表达式核对两路输出。

`expression-compiler.mjs` 来自下载时网页使用的 `src/tools/expression-compiler.js`，压缩包只改文件名，保留原内容。`compile.mjs` 负责读取案例和生成可解析的报告。保存另一份 ZIP 即可保留网页版本，用来对照你改过的引擎。
