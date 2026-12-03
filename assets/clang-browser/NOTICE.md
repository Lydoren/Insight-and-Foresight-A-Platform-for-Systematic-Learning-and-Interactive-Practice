# 浏览器 C／C++ 编译器来源与许可

工具链来自 npm 官方发布 `@yowasp/clang@22.0.0-git20542-10`。原归档 SHA-256 为 `6230ea1afa9691fa065935cf68c01642ff9b31c183fe8ac64cdfda025df06009`。`bundle.js` 与三个小型 WASM 模块保持上游原始字节。主 WASM 采用 gzip 封装。资源 TAR 拆成 C 基础部分和 C++ 补充部分，文件记录保留上游字节。[上游源码](https://github.com/YoWASP/clang) · [固定发布包](https://registry.npmjs.org/@yowasp/clang/-/clang-22.0.0-git20542-10.tgz)

YoWASP Clang 仓库采用 Apache-2.0，发布包的 npm 元数据列为 ISC。随附的编译器 JavaScript 使用 ISC 许可的 YoWASP Runtime JS 11.0.67，并包含 MIT 许可的 nanotar。`licenses` 目录包含这些上游全文。[YoWASP Clang 许可](https://github.com/YoWASP/clang/blob/develop/LICENSE.txt) · [Runtime 许可](https://github.com/YoWASP/runtime-js/blob/develop/LICENSE.txt) · [nanotar](https://github.com/unjs/nanotar)

Clang、LLD、compiler-rt、libc++ 与 libc++abi 来自 LLVM 项目，带 LLVM 例外的 Apache-2.0 许可全文见 `licenses/LLVM.txt`。YoWASP 软件源码的 LLVM 子模块锁定为 `97196c8eeb1d495fa43bb8af2fb26af5ef5b89fb`。[LLVM 子模块](https://github.com/YoWASP/llvm-project/tree/97196c8eeb1d495fa43bb8af2fb26af5ef5b89fb)

WASI libc 源码锁定为 `ac020b86fd44bafe60aa4fa12f407d16e3731329`。`licenses` 中同时保留其总体许可、三种许可全文及 musl、Cloudlibc、musl-fts、WASI 头文件、dlmalloc、emmalloc 和 Emscripten 的相应告知。编译工具链的组件适配器由 JCO 1.15.1 产生，JCO／Wasmtime 的 Apache-2.0 与 LLVM 例外全文另附。[WASI libc 许可](https://github.com/WebAssembly/wasi-libc/blob/ac020b86fd44bafe60aa4fa12f407d16e3731329/LICENSE) · [JCO 1.15.1](https://www.npmjs.com/package/@bytecodealliance/jco/v/1.15.1) · [Wasmtime 许可](https://github.com/bytecodealliance/wasmtime/blob/main/LICENSE)

`wasi-host.mjs` 来自 devtoolry/tiny-wasi-host 提交 `b31a831b1271940d58f25a7b5ea8cb639c5bfca7`，保留原始字节及 MIT 许可。该宿主提供固定输入和标准输出，在无挂载文件系统的 WASI preview1 模式中运行编译结果。[锁定宿主源码](https://github.com/devtoolry/tiny-wasi-host/tree/b31a831b1271940d58f25a7b5ea8cb639c5bfca7)

本站 Worker 从页面接收上述工具链字节。它在内存中解压和加载 Clang，将练习源码编译为 WASI preview1 模块，然后为每个用例分别启动程序。C 使用 C17，C++ 使用 C++17 并关闭异常处理。
