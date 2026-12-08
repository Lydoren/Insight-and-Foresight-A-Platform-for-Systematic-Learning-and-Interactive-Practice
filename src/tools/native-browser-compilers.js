const clangAssets = [
  'bundle.js', 'wasi-host.mjs', 'llvm.core.wasm.gz', 'llvm.core2.wasm',
  'llvm.core3.wasm', 'llvm.core4.wasm', 'llvm-resources.c.tar.gz',
];
const javaAssets = ['compiler.wasm-runtime.js', 'compiler.wasm', 'compile-classlib-teavm.bin', 'runtime-classlib-teavm.bin'];

export const browserCompilers = {
  java: { directory:'java-browser', assets:javaAssets },
  c: { directory:'clang-browser', assets:clangAssets },
  cpp: { directory:'clang-browser', assets:[...clangAssets, 'llvm-resources.cpp.tar.gz'] },
};

export function hasBrowserCompiler(language) {
  return typeof language === 'string' && Object.hasOwn(browserCompilers, language);
}
