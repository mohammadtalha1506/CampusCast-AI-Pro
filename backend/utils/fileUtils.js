const fs = require('fs');
const path = require('path');
const logger = require('./logger');

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    logger.debug(`Created directory: ${dirPath}`);
  }
  return dirPath;
}

function cleanDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      try {
        const stat = fs.statSync(filePath);
        if (stat.isFile()) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        logger.warn(`Could not delete file ${filePath} during cleanup: ${err.message}`);
      }
    }
    logger.debug(`Cleaned directory: ${dirPath}`);
  }
}

function getFileSize(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return stats.size;
  } catch {
    return 0;
  }
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function deleteFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (err) {
    logger.error(`Failed to delete file: ${filePath}`, err.message);
  }
  return false;
}

function listFiles(dirPath, extension = null) {
  try {
    if (!fs.existsSync(dirPath)) return [];
    let files = fs.readdirSync(dirPath);
    if (extension) {
      files = files.filter(f => f.endsWith(extension));
    }
    return files.map(f => ({
      name: f,
      path: path.join(dirPath, f),
      size: getFileSize(path.join(dirPath, f)),
      modified: fs.statSync(path.join(dirPath, f)).mtime,
    }));
  } catch {
    return [];
  }
}

function initializeStorageDirectories(config) {
  const dirs = [
    config.storage.streams,
    config.storage.recordings,
    config.storage.uploads,
    config.storage.database,
  ];
  for (const dir of dirs) {
    ensureDirectory(dir);
  }
  logger.info('Storage directories initialized');
}

module.exports = {
  ensureDirectory,
  cleanDirectory,
  getFileSize,
  formatFileSize,
  deleteFile,
  listFiles,
  initializeStorageDirectories,
};
