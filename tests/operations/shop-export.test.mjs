import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {optimizeShopAssets} from '../../scripts/optimize-shop-assets.mjs';

test('shop export keeps image URLs and transparency while reducing oversized artwork', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'statoz-shop-'));
  try {
    const file = path.join(root, 'portrait.png');
    await sharp({create: {width: 1600, height: 1400, channels: 4, background: '#ff000080'}}).png().toFile(file);
    assert.equal(await optimizeShopAssets(root), 1);
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.format, 'png');
    assert.equal(metadata.width, 768);
    assert.equal(metadata.hasAlpha, true);
  } finally {
    await fs.rm(root, {recursive: true, force: true});
  }
});
