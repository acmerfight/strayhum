import { brotliCompressSync, constants } from 'node:zlib';

// Store a brotli copy, at the highest quality, beside each matching build file.
// The Worker serves it to clients that accept brotli; compression on the fly
// at the edge stops at a lower quality.
export function precompress(test) {
  return {
    name: 'precompress',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type !== 'asset' || !test.test(file.fileName)) continue;
        const source = typeof file.source === 'string' ? Buffer.from(file.source) : file.source;
        this.emitFile({ type: 'asset', fileName: `${file.fileName}.br`, source: brotliCompressSync(source, {
          params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: source.length },
        }) });
      }
    },
  };
}
