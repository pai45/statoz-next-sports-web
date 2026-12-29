import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
// On Windows, Next writes a directory tree for a URL that the router requests
// as a single dotted filename. For the thousands of player pages, normalize
// the generated filename in place, keeping one copy just as on POSIX.
export async function fixStaticPrefetch(output) {
  let aliases = 0;
  const root = path.resolve(output);
  async function walk(prefix = '') {
    for (const entry of await fs.readdir(path.join(root, prefix), {withFileTypes:true})) {
      if (entry.isSymbolicLink()) throw Error('Linked static export');
      const rel = prefix ? prefix + '/' + entry.name : entry.name;
      if (entry.isDirectory()) {
        await walk(rel);
        continue;
      }
      const parts = rel.split('/');
      const index = parts.findIndex(part => part.startsWith('__next.'));
      if (index < 0 || index === parts.length - 1 || !rel.endsWith('.txt')) continue;
      const route = parts.slice(0, index);
      const alias = [...route, parts.slice(index).join('.')].join('/');
      const from = path.join(root, rel);
      const to = path.join(root, alias);
      const existing = await fs.readFile(to).catch(error => {
        if (error.code === 'ENOENT') return null;
        throw error;
      });
      if (existing) {
        if (hash(existing) !== hash(await fs.readFile(from))) throw Error('Conflicting static segment alias: ' + alias);
        continue;
      }
      if (route.includes('players')) {
        await fs.rename(from, to);
      } else {
        await fs.copyFile(from, to, fs.constants.COPYFILE_EXCL);
      }
      aliases++;
    }
  }
  await walk();
  await fs.writeFile(path.join(root, '.nojekyll'), '');
  return aliases;
}
