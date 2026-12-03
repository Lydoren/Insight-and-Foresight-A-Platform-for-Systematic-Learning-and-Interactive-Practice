# SQLite WebAssembly runtime

SQLite 3.54.1, official SQLite WASM/JavaScript build. The workbench uses the upstream ES module and WebAssembly binary with an in-memory database. The browser loads both files from this directory. [Official download](https://www.sqlite.org/2026/sqlite-wasm-3540100.zip) · [WebAssembly documentation](https://sqlite.org/wasm)

The upstream archive SHA3-256 is `87e24f6a4588692310b7942dc2fa7c7275bb9ba2e01d553e4115aa4a904a0050`. Included upstream files, unchanged:

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| sqlite3.mjs | 438,757 | `7f66120f5bb79d0646af88f5c27510ed26d731e801d96e4024d24878dec5a86a` |
| sqlite3.wasm | 879,430 | `10fd727b37924755edc12c2f3ead0d54155d8f2d9f2abf6a1ef9b2b2597e0a51` |

SQLite is dedicated to the public domain. The JavaScript module retains its notice for Emscripten-generated code, including the MIT and University of Illinois/NCSA terms. [SQLite copyright](https://www.sqlite.org/copyright.html) · [Included Emscripten license](EMSCRIPTEN-LICENSE.txt)
