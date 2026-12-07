import {register} from 'node:module';
import {fileURLToPath} from 'node:url';

process.env.TSX_TSCONFIG_PATH = fileURLToPath(new URL('../tsconfig.stats.json', import.meta.url));
// CSS modules plus next/image interop: the F1 race report renders a track diagram.
register('./picks-ui-loader.mjs', import.meta.url);
await import('tsx');
