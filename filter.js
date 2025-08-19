import fs from 'fs';
import path from 'path';

function readUrlsFromFile(filepath) {
  const data = fs.readFileSync(filepath, 'utf-8');
  return data.split(/\r?\n/).filter(line => line.trim() !== '');
}

function ensureDirExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function folderNameFromUrl(folderUrl) {
  // Превращаем url папки в безопасное имя файла
  // Например: https://rusbor.ru/upload/iblock -> rusbor.ru_upload_iblock
  return folderUrl.replace(/https?:\/\//, '').replace(/[\/\\]/g, '_');
}

function saveFilteredUrls(folder, folderUrl, urls) {
  const filename = folderNameFromUrl(folderUrl) + '.txt';
  const filePath = path.join(folder, filename);
  fs.writeFileSync(filePath, urls.join('\n'), 'utf-8');
  console.log(`Сохранено ${urls.length} ссылок в ${filename}`);
}

function filterAndSaveUrls(urls, folders) {
  const outputDir = 'filtered-links';
  ensureDirExists(outputDir);

  folders.forEach(folderUrl => {
    const filtered = urls.filter(url => url.startsWith(folderUrl));
    if (filtered.length > 0) {
      saveFilteredUrls(outputDir, folderUrl, filtered);
    }
  });
}

const urls = readUrlsFromFile('links.txt');

const folders = [
  'https://rusbor.ru/upload/iblock',
  'https://rusbor.ru/upload/',
  'https://rusbor.ru/images/',
  'https://rusbor.ru/upload/resize_cache/iblock',
  'https://rusbor.ru/upload/medialibrary/',

];

filterAndSaveUrls(urls, folders);
