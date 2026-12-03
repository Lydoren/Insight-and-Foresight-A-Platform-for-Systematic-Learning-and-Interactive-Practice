# Java 浏览器编译器

浏览器内的 OpenJDK 25 javac 和 TeaVM 0.14.1。TeaVM 提供的运行库覆盖部分 Java API。编译和运行使用本地资源，执行程序无法从文件系统导入网络文件。

## 上游与许可

以下运行时文件原样取自 [live-codes/java 固定提交](https://github.com/live-codes/java/tree/6a651fab510e712328ec164eb7af7de50e782e99) 的 `dist/teavm/`，包版本为 `@live-codes/java-wasm 0.1.0`。

| 文件 | SHA-256 |
| --- | --- |
| `compiler.wasm-runtime.js` | `4709a64b0b979090bb14999720576d614f13127932109ea3c9638154c04887cc` |
| `compiler.wasm` | `bad2b9856e263d185d09bb377daa85f25a09598da8b2854111e3db5358dc3dc8` |
| `compile-classlib-teavm.bin` | `2148f03d1ff554c8114d434cb826d4c4abad9d898df82f9115daa6ac1be16dba` |
| `runtime-classlib-teavm.bin` | `f677a5f6a2e9daa94a1438982737e7778777cf23ec93eca303e49aa9dee45a16` |

`LICENSE` 包含上游的 Apache License 2.0。随包保留的 `THIRD-PARTY-NOTICES.md` 记录了 OpenJDK 的 GPLv2 和 Classpath Exception 全文及对应源码。其清单描述了上游包，也包含本项目未使用的调试模块。

对应源码与构建说明

- [TeaVM 0.14.1 和 OpenJDK 编译器打包源码固定提交](https://github.com/Vsprocessing/teavm-javac/tree/d1514ab06d3690b0bc227b70fd2a7ff196b3b0a6)
- [上游补丁目录和构建清单](https://github.com/live-codes/java/tree/6a651fab510e712328ec164eb7af7de50e782e99/patches)
- [OpenJDK 25 源码](https://github.com/openjdk/jdk/tree/jdk-25%2B36) · [OpenJDK GPLv2 与 Classpath Exception](https://openjdk.org/legal/gplv2+ce.html)
