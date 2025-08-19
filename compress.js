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
const MIN_QUALITY = 70;
const START_QUALITY = 90;
const MAX_WIDTH = 1280;
const WIDTH_STEP = 100;

async function compressImage(inputPath, outputPath) {
  let quality = START_QUALITY;
  let width;
  let compressedBuffer;
  let metadata = await sharp(inputPath).metadata();

  // Начинаем с оригинального размера или MAX_WIDTH, если ширина больше
  width = metadata.width && metadata.width > MAX_WIDTH ? MAX_WIDTH : metadata.width;

  while (true) {
    const imagePipeline = sharp(inputPath).resize({ width });

    compressedBuffer = await imagePipeline.jpeg({ quality, mozjpeg: true }).toBuffer();

    if (compressedBuffer.length <= TARGET_SIZE) {
      // Размер подходит, выходим
      break;
    }

    // Если качество выше минимального, снижаем качество
    if (quality > MIN_QUALITY) {
      quality -= 5;
    } else if (width > 800) {
      // Если качество достигло минимума, уменьшаем ширину с шагом WIDTH_STEP (но не менее 800 px)
      width -= WIDTH_STEP;
      quality = MIN_QUALITY; // качество фиксируем на минимуме
    } else {
      // Достигнуты минимальные параметры, заканчиваем
      break;
    }
  }

  await sharp(compressedBuffer).toFile(outputPath);

  return { size: compressedBuffer.length, quality, width };
}

async function compressAllImages() {
  ensureDirExists(outputDir);
  const files = fs.readdirSync(inputDir);

  console.log(`Найдено файлов для сжатия: ${files.length}`);

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      console.log(`Пропускаем неподдерживаемый формат: ${file}`);
      continue;
    }

    try {
      const inputPath = path.join(inputDir, file);
      const outputPath = path.join(outputDir, file.replace(/\.(png|webp)$/i, '.jpg')); // конвертация PNG и WebP в JPG

      const { size, quality, width } = await compressImage(inputPath, outputPath);

      console.log(`Сжатие ${file}: размер ${(size / 1024).toFixed(1)} КБ, качество ${quality}, ширина ${width}px`);
    } catch (err) {
      console.error(`Ошибка сжатия ${file}: ${err.message}`);
    }
  }

  console.log('Сжатие завершено');
}

compressAllImages();
