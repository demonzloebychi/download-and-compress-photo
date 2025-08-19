import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputDir = path.join(__dirname, 'downloaded_images');
const outputDir = path.join(__dirname, 'compressed_images');

function ensureDirExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const TARGET_SIZE = 102400; // 100 Кбайт
const MIN_SIZE = 51200; // 50 Кбайт
const MAX_SIZE = 153600; // 150 Кбайт
const MIN_QUALITY = 70;
const START_QUALITY = 90;
const MAX_WIDTH = 1280;
const WIDTH_STEP = 100;

async function compressImage(inputPath, outputPath) {
  let quality = START_QUALITY;
  let width;
  let compressedBuffer;
  let metadata = await sharp(inputPath).metadata();

  width = metadata.width && metadata.width > MAX_WIDTH ? MAX_WIDTH : metadata.width;

  while (true) {
    const imagePipeline = sharp(inputPath).resize({ width });

    compressedBuffer = await imagePipeline.jpeg({ quality, mozjpeg: true }).toBuffer();

    if (compressedBuffer.length <= TARGET_SIZE) {
      break;
    }

    if (quality > MIN_QUALITY) {
      quality -= 5;
    } else if (width > 800) {
      width -= WIDTH_STEP;
      quality = MIN_QUALITY;
    } else {
      break;
    }
  }

  await sharp(compressedBuffer).toFile(outputPath);

  return { size: compressedBuffer.length, quality, width };
}

async function compressAllImages() {
  ensureDirExists(outputDir);
  const files = fs.readdirSync(inputDir);

  console.log(`Найдено файлов для обработки: ${files.length}`);

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      console.log(`Пропускаем неподдерживаемый формат: ${file}`);
      continue;
    }

    const inputPath = path.join(inputDir, file);
    const stats = fs.statSync(inputPath);

    if (stats.size >= MIN_SIZE && stats.size <= MAX_SIZE) {
      console.log(`Пропускаем файл ${file} с подходящим размером ${(stats.size / 1024).toFixed(1)} КБ`);
      continue; // Не перезаписываем файлы с размером ~100 Кбайт
    }

    try {
      const outputPath = path.join(outputDir, file.replace(/\.(png|webp)$/i, '.jpg'));

      const { size, quality, width } = await compressImage(inputPath, outputPath);

      console.log(`Сжатие ${file}: размер ${(size / 1024).toFixed(1)} КБ, качество ${quality}, ширина ${width}px`);
    } catch (err) {
      console.error(`Ошибка сжатия ${file}: ${err.message}`);
    }
  }

  console.log('Обработка завершена');
}

compressAllImages();
