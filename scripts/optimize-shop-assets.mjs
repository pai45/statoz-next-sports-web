import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Keep public URLs and alpha channels intact while limiting the size of the
// exported artwork. The original source files remain untouched.
export async function optimizeShopAssets(root) {
  const files = [];
  async function collect(dir) {
    for (const entry of await fs.readdir(dir, {withFileTypes: true})) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await collect(file);
      else if (entry.isFile() && /\.(png|webp)$/i.test(entry.name)) files.push(file);
    }
  }
  await collect(root);
  let index = 0;
  async function worker() {
    while (index < files.length) {
      const file = files[index++];
      const original = await fs.readFile(file);
      const image = sharp(original).resize({width: 768, height: 768, fit: 'inside', withoutEnlargement: true});
      const optimized = file.toLowerCase().endsWith('.png')
        ? await image.png({palette: true, quality: 82}).toBuffer()
        : await image.webp({quality: 82}).toBuffer();
      if (optimized.length < original.length) await fs.writeFile(file, optimized);
    }
  }
  await Promise.all(Array.from({length: 4}, worker));
  return files.length;
}
