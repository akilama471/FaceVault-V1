#!/usr/bin/env node

// Script to download face recognition models for local use

import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const modelsDir = path.join(__dirname, 'client', 'public', 'models');
const modelFiles = [
  'face_landmark_68_model-weights_manifest.json',
  'face_recognition_model-weights_manifest.json',
  'tiny_face_detector_model-weights_manifest.json',
  'face_expression_model-weights_manifest.json'
];

// Create models directory if it doesn't exist
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

// Download function
function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded: ${dest}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => { }); // Delete the file async
      reject(err);
    });
  });
}

// Download all model files
async function downloadModels() {
  console.log('Downloading face recognition models...');

  try {
    for (const file of modelFiles) {
      const url = `https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/${file}`;
      const dest = path.join(modelsDir, file);

      // Check if file already exists
      if (fs.existsSync(dest)) {
        console.log(`File already exists: ${file}`);
        continue;
      }

      await downloadFile(url, dest);
    }

    console.log('All models downloaded successfully!');
  } catch (error) {
    console.error('Error downloading models:', error);
    process.exit(1);
  }
}

// Run the download
downloadModels();