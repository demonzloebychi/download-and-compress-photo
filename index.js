import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const downloadDir = path.join(__dirname, 'downloaded_images');

function ensureDirExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readLinksFromFile(filepath) {
  const data = fs.readFileSync(filepath, 'utf8');
  return data.split(/\r?\n/).filter(line => line.trim() !== '');
}

function downloadImage(url, dest, retries = 3) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    client.get(url, (res) => {
      const statusCode = res.statusCode;

      if (statusCode >= 300 && statusCode < 400 && res.headers.location) {
        if (retries > 0) {
          res.resume();
          return resolve(downloadImage(res.headers.location, dest, retries - 1));
        } else {
          res.resume();
          return reject(new Error(`Too many redirects for ${url}`));
        }
      } else if (statusCode !== 200) {
        res.resume();
        return reject(new Error(`Failed to get '${url}' (${statusCode})`));
      }

      const file = fs.createWriteStream(dest);
      let downloadedBytes = 0;
      const contentLength = parseInt(res.headers['content-length'] || '0', 10);

      res.on('data', (chunk) => {
        downloadedBytes += chunk.length;
      });

      res.pipe(file);

      file.on('finish', () => {
        file.close(() => {
          if (contentLength && downloadedBytes < contentLength) {
            fs.unlink(dest, () => {
              reject(new Error(`File incomplete: downloaded ${downloadedBytes} bytes, expected ${contentLength}`));
            });
          } else {
            resolve();
          }
        });
      });

      file.on('error', (err) => {
        fs.unlink(dest, () => reject(err));
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function downloadAllImagesFromFile(filepath) {
  const links = readLinksFromFile(filepath);
  console.log(`Найдено ссылок: ${links.length}`);

  ensureDirExists(downloadDir);

  const failedDownloads = [];
  const seenFilenames = new Map();

  for (let i = 0; i < links.length; i++) {
    const url = links[i];
    let filename = path.basename(url);

    // Проверяем повтор имени файла и добавляем суффикс __repeated, если нужно
    if (seenFilenames.has(filename)) {
      const count = seenFilenames.get(filename) + 1;
      seenFilenames.set(filename, count);
      const ext = path.extname(filename);
      const nameWithoutExt = path.basename(filename, ext);
      filename = `${nameWithoutExt}__repeated${count}${ext}`;
    } else {
      seenFilenames.set(filename, 0);
    }

    const destPath = path.join(downloadDir, filename);
    try {
      console.log(`Скачиваем (${i + 1}/${links.length}): ${url}`);
      await downloadImage(url, destPath);
      console.log(`Скачано: ${filename}`);
    } catch (err) {
      console.error(`Ошибка при скачивании ${url}: ${err.message}`);
      failedDownloads.push(filename);
    }
  }

  console.log('Все загрузки завершены');

  if (failedDownloads.length > 0) {
    console.log('Файлы, которые не удалось скачать:');
    failedDownloads.forEach(f => console.log(f));
  }
}

downloadAllImagesFromFile('rusbor.ru_upload_resize_cache_iblock.txt');
