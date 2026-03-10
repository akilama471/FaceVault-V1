import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import multer from "multer";
import { z } from "zod";
import { insertFileSchema } from "@shared/schema";
import fs from "fs/promises";
import path from "path";
import { fileTypeFromFile } from 'file-type';

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// Allowed mime types for security
const ALLOWED_MIME_TYPES = [
  'text/plain',
  'text/html',
  'text/css',
  'text/javascript',
  'application/json',
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'application/zip',
  'application/x-tar',
  'application/gzip'
];

// Function to check if file type is allowed
async function isFileTypeAllowed(filePath: string, originalMimeType: string): Promise<boolean> {
  try {
    // Check file type using magic numbers
    const fileType = await fileTypeFromFile(filePath);
    
    // Log the detected file type for debugging
    console.log(`Detected file type: ${fileType?.mime || 'unknown'} for file: ${filePath}`);
    console.log(`Original MIME type from client: ${originalMimeType}`);
    
    // First, try to use the detected file type
    if (fileType) {
      const isAllowed = ALLOWED_MIME_TYPES.includes(fileType.mime);
      console.log(`File type ${fileType.mime} is ${isAllowed ? 'allowed' : 'not allowed'}`);
      return isAllowed;
    }
    
    // If file-type library can't detect the file, try to use the original MIME type from the client
    if (originalMimeType && ALLOWED_MIME_TYPES.includes(originalMimeType)) {
      console.log(`Using original MIME type from client: ${originalMimeType}`);
      return true;
    }
    
    // If we can't determine the file type, check the file extension as a fallback
    const extension = filePath.split('.').pop()?.toLowerCase();
    const extensionToMime: Record<string, string> = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'pdf': 'application/pdf',
      'txt': 'text/plain',
      'html': 'text/html',
      'css': 'text/css',
      'js': 'text/javascript',
      'json': 'application/json',
      'mp4': 'video/mp4',
      'webm': 'video/webm',
      'ogg': 'video/ogg',
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'zip': 'application/zip',
      'tar': 'application/x-tar',
      'gz': 'application/gzip'
    };
    
    const fallbackMime = extension ? extensionToMime[extension] : null;
    if (fallbackMime && ALLOWED_MIME_TYPES.includes(fallbackMime)) {
      console.log(`Fallback to extension-based detection: ${fallbackMime}`);
      return true;
    }
    
    // If we can't determine the file type, reject it
    console.log('File type could not be determined and is not allowed');
    return false;
  } catch (error) {
    // If there's an error detecting the file type, reject it
    console.error('Error detecting file type:', error);
    return false;
  }
}

// Function to perform basic antivirus check (placeholder)
async function performAntivirusCheck(filePath: string): Promise<boolean> {
  // In a real implementation, you would integrate with an antivirus service
  // For now, we'll just return true to simulate a successful check
  // This is a placeholder and should be replaced with actual antivirus scanning
  
  // Example of what a real implementation might look like:
  // const result = await antivirusService.scanFile(filePath);
  // return result.isClean;
  
  console.log(`Performing antivirus check on ${filePath}`);
  return true; // Placeholder - always returns clean
}

function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes
  setupAuth(app);

  // File upload endpoint
  app.post('/api/files/upload', requireAuth, upload.single('file'), async (req: any, res) => {
    try {
      console.log('File upload request received');
      console.log('Uploaded file info:', req.file);
      console.log('Request body:', req.body);
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Perform antivirus check
      const isClean = await performAntivirusCheck(req.file.path);
      if (!isClean) {
        // Clean up the uploaded file
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: "File failed antivirus check" });
      }

      // Check file type
      const isAllowedType = await isFileTypeAllowed(req.file.path, req.file.mimetype);
      if (!isAllowedType) {
        // Clean up the uploaded file
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: "File type not allowed" });
      }

      const fileData = z.object({
        originalName: z.string(),
        description: z.string().optional(),
        encryptedAESKey: z.string(),
        fileIv: z.string(),
        autoDelete: z.string().optional().transform(val => val === 'true'),
      }).parse(req.body);

      // Create file record
      const file = await storage.createFile({
        userId: req.user.id,
        filename: req.file.filename,
        originalName: fileData.originalName,
        mimeType: req.file.mimetype,
        size: req.file.size,
        description: fileData.description,
        encryptedAESKey: fileData.encryptedAESKey,
        fileIv: fileData.fileIv,
        autoDelete: fileData.autoDelete || false,
      });

      res.json(file);
    } catch (error: any) {
      // Clean up uploaded file on error
      if (req.file) {
        await fs.unlink(req.file.path).catch(() => {});
      }
      console.error('File upload error:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // Get user's files
  app.get('/api/files', requireAuth, async (req: any, res) => {
    try {
      const files = await storage.getUserFiles(req.user.id);
      res.json(files);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Download encrypted file
  app.get('/api/files/:id/download', requireAuth, async (req: any, res) => {
    try {
      const file = await storage.getFile(req.params.id, req.user.id);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      const filePath = path.join('uploads', file.filename);
      
      // Update last accessed timestamp
      await storage.updateFileAccess(file.id, req.user.id);

      // Send file with proper headers
      res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
      res.setHeader('Content-Type', file.mimeType);
      res.sendFile(path.resolve(filePath));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Delete file
  app.delete('/api/files/:id', requireAuth, async (req: any, res) => {
    try {
      const file = await storage.getFile(req.params.id, req.user.id);
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      // Delete physical file
      const filePath = path.join('uploads', file.filename);
      await fs.unlink(filePath).catch(() => {}); // Ignore errors if file doesn't exist

      // Delete database record
      await storage.deleteFile(file.id, req.user.id);

      res.json({ message: "File deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update user cryptographic keys
  app.post('/api/user/keys', requireAuth, async (req: any, res) => {
    try {
      const keyData = z.object({
        publicKey: z.string(),
        wrappedPrivateKey: z.string(),
        faceEnrolled: z.boolean(),
      }).parse(req.body);

      const updatedUser = await storage.updateUser(req.user.id, keyData);
      res.json(updatedUser);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Get file statistics
  app.get('/api/stats', requireAuth, async (req: any, res) => {
    try {
      const files = await storage.getUserFiles(req.user.id);
      const totalSize = files.reduce((sum, file) => sum + file.size, 0);
      
      res.json({
        totalFiles: files.length,
        totalSize: totalSize,
        encryptedFiles: files.length,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}