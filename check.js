import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const downloadDir = path.join(__dirname, 'downloaded_images');

function readLinksFromFile(filepath) {
  const data = fs.readFileSync(filepath, 'utf8');
  return data.split(/\r?\n/).filter(line => line.trim() !== '');
}

function analyzeFiles(linksFile, folder) {
  const links = readLinksFromFile(linksFile);
  const filenames = links.map(url => path.basename(url));

  // Проверяем дубликаты в списке ссылок
  const nameCounts = filenames.reduce((acc, name) => {
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});
  const duplicates = Object.entries(nameCounts).filter(([name, count]) => count > 1);
  if (duplicates.length > 0) {
    console.log('В списке есть дубликаты имен файлов:');
    duplicates.forEach(([name, count]) => console.log(`${name}: ${count} раза`));
  } else {
    console.log('Дубликатов имен файлов в списке нет.');
  }

  // Читаем файлы в папке
  const actualFiles = fs.existsSync(folder) ? fs.readdirSync(folder) : [];
  // Объект с размерами файлов
  const filesInfo = actualFiles.map(name => {
    const size = fs.statSync(path.join(folder, name)).size;
    return { name, size };
  });

  // Выводим статистику по найденным файлам
  console.log(`Файлов в папке: ${filesInfo.length}`);
  const emptyFiles = filesInfo.filter(f => f.size === 0);
  if (emptyFiles.length > 0) {
    console.log(`Пустых (0 байт) файлов в папке: ${emptyFiles.length}`);
    emptyFiles.forEach(f => console.log(` - ${f.name}`));
  }

  // Выводим недостающие файлы из списка (по имени)
  const missingFiles = filenames.filter(name => !actualFiles.includes(name));
  if (missingFiles.length > 0) {
    console.log(`Недостающие файлы (по имени) из списка: ${missingFiles.length}`);
    missingFiles.forEach(name => console.log(name));
  } else {
    console.log('Все файлы из списка присутствуют в папке (по имени).');
  }
}

analyzeFiles('links.txt', downloadDir);
