#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Simple PNG generator - creates solid color squares with gradient
function createPNG(width, height, color) {
  const pixels = Buffer.alloc(width * height * 4);

  // Fill with gradient from color to lighter version
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const gradient = y / height;

      pixels[idx] = Math.floor(r + (255 - r) * gradient * 0.3);     // R
      pixels[idx + 1] = Math.floor(g + (255 - g) * gradient * 0.3); // G
      pixels[idx + 2] = Math.floor(b + (255 - b) * gradient * 0.3); // B
      pixels[idx + 3] = 255; // A
    }
  }

  return pixels;
}

// Create a simple PNG header and data
function createSimplePNG(width, height, color) {
  // This creates a valid minimal PNG
  const zlib = require('zlib');

  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk (image header)
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type (RGBA)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Create CRC
  const crc32 = (buf) => {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc = crc ^ buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  // Create chunks
  const chunks = [];

  // IHDR chunk
  const ihdrChunk = Buffer.alloc(8 + 13 + 4);
  ihdrChunk.writeUInt32BE(13, 0);
  ihdrChunk.write('IHDR', 4);
  ihdr.copy(ihdrChunk, 8);
  const ihdrCrc = crc32(ihdrChunk.slice(4, 8 + 13));
  ihdrChunk.writeUInt32BE(ihdrCrc, 8 + 13);
  chunks.push(ihdrChunk);

  // IDAT chunk (image data) - simplified
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  // Create image data with scanlines
  const imageData = Buffer.alloc((width * 4 + 1) * height);
  let idx = 0;

  for (let y = 0; y < height; y++) {
    imageData[idx++] = 0; // filter type
    for (let x = 0; x < width; x++) {
      const gradient = y / height;
      imageData[idx++] = Math.floor(r + (255 - r) * gradient * 0.3);
      imageData[idx++] = Math.floor(g + (255 - g) * gradient * 0.3);
      imageData[idx++] = Math.floor(b + (255 - b) * gradient * 0.3);
      imageData[idx++] = 255;
    }
  }

  const compressed = require('zlib').deflateSync(imageData);

  const idatChunk = Buffer.alloc(8 + compressed.length + 4);
  idatChunk.writeUInt32BE(compressed.length, 0);
  idatChunk.write('IDAT', 4);
  compressed.copy(idatChunk, 8);
  const idatCrc = crc32(idatChunk.slice(4, 8 + compressed.length));
  idatChunk.writeUInt32BE(idatCrc, 8 + compressed.length);
  chunks.push(idatChunk);

  // IEND chunk
  const iendChunk = Buffer.alloc(12);
  iendChunk.writeUInt32BE(0, 0);
  iendChunk.write('IEND', 4);
  iendChunk.writeUInt32BE(0xae426082, 8); // CRC for IEND
  chunks.push(iendChunk);

  // Combine all parts
  return Buffer.concat([signature, ...chunks]);
}

try {
  const publicDir = path.join(__dirname, 'public');

  // Create icon sizes
  const sizes = [
    { name: 'pwa-192x192.png', size: 192 },
    { name: 'pwa-512x512.png', size: 512 },
    { name: 'pwa-maskable-192x192.png', size: 192 },
    { name: 'pwa-maskable-512x512.png', size: 512 },
  ];

  const color = '#C9A87C';

  sizes.forEach(({ name, size }) => {
    const png = createSimplePNG(size, size, color);
    fs.writeFileSync(path.join(publicDir, name), png);
    console.log(`✓ Created ${name}`);
  });

  // Create apple-touch-icon
  const applePng = createSimplePNG(180, 180, color);
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), applePng);
  console.log('✓ Created apple-touch-icon.png');

  // Create favicon
  const faviconPng = createSimplePNG(32, 32, color);
  fs.writeFileSync(path.join(publicDir, 'favicon.png'), faviconPng);
  console.log('✓ Created favicon.png');

  console.log('\n✅ All PWA icons generated successfully!');
} catch (error) {
  console.error('Error generating icons:', error);
  process.exit(1);
}
