# MicroPython WebAssembly

This directory contains the official MicroPython PyScript build, version 1.27.0, from the npm registry. MicroPython is distributed under its MIT license. The included Emscripten license covers the generated loader's upstream toolchain.

- [Pinned npm package archive](https://registry.npmjs.org/@micropython/micropython-webassembly-pyscript/-/micropython-webassembly-pyscript-1.27.0.tgz)
- [MicroPython v1.27.0 WebAssembly source](https://github.com/micropython/micropython/tree/v1.27.0/ports/webassembly)
- [Emscripten source](https://github.com/emscripten-core/emscripten)

The archive integrity is `sha512-DnXx4EqxgkeaFESrS3uKrL7mLMk4mRTd0mMzaOd3HUSiZUOAE7t11uLnjf3ftF87N2xm4knHnWEKcVK4IYIUDA==`.

`micropython.wasm` is unchanged. The generated `micropython.mjs` loader passes through one additional `wasmBinary` option so the interpreter can initialize from verified workbook assets inside a worker with network access disabled.
