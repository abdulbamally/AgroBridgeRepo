// src/services/imageStorage.service.ts
// Abstract storage service - can be easily switched to GCS later

import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export interface StorageConfig {
    basePath: string;
    maxFileSize: number; // in bytes
    allowedMimeTypes: string[];
}

export interface ImageMetadata {
    id: string;
    filePath: string;
    url: string;
    mimeType: string;
    fileSize: number;
}

class ImageStorageService {
    private config: StorageConfig;

    constructor(config: StorageConfig) {
        this.config = config;
        this.ensureDirectoriesExist();
    }

    /**
     * Ensure all necessary directories exist
     */
    private async ensureDirectoriesExist() {
        const directories = [
            this.config.basePath,
            path.join(this.config.basePath, 'products'),
            path.join(this.config.basePath, 'temp'),
            path.join(this.config.basePath, 'profiles'),
        ];

        for (const dir of directories) {
            try {
                await fs.mkdir(dir, { recursive: true });
            } catch (error) {
                console.error(`Error creating directory ${dir}:`, error);
            }
        }
    }

    /**
     * Validate file before saving
     */
    private validateFile(file: Express.Multer.File): void {
        // Check file size
        if (file.size > this.config.maxFileSize) {
            throw new Error(`File size exceeds maximum of ${this.config.maxFileSize / 1024 / 1024}MB`);
        }

        // Check MIME type
        if (!this.config.allowedMimeTypes.includes(file.mimetype)) {
            throw new Error(`File type ${file.mimetype} is not allowed. Allowed types: ${this.config.allowedMimeTypes.join(', ')}`);
        }
    }

    /**
     * Get file extension from MIME type
     */
    private getExtensionFromMimeType(mimeType: string): string {
        const mimeToExt: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/jpg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
            'image/gif': 'gif',
        };
        return mimeToExt[mimeType] || 'jpg';
    }

    /**
     * Save image to temporary storage (before product creation)
     */
    async saveTempImage(file: Express.Multer.File, userId: string): Promise<ImageMetadata> {
        this.validateFile(file);

        const imageId = randomUUID();
        const extension = this.getExtensionFromMimeType(file.mimetype);
        const fileName = `${imageId}.${extension}`;
        const userDir = path.join(this.config.basePath, 'temp', userId);

        // Ensure user directory exists
        await fs.mkdir(userDir, { recursive: true });

        const filePath = path.join(userDir, fileName);
        await fs.writeFile(filePath, file.buffer);

        return {
            id: imageId,
            filePath: `temp/${userId}/${fileName}`,
            url: `/uploads/temp/${userId}/${fileName}`, // Public URL
            mimeType: file.mimetype,
            fileSize: file.size,
        };
    }

    /**
     * Move image from temp to permanent location (after product creation)
     */
    async moveToProduct(
        imageId: string,
        tempPath: string,
        userId: string,
        productId: string
    ): Promise<ImageMetadata> {
        const oldPath = path.join(this.config.basePath, tempPath);
        const productDir = path.join(this.config.basePath, 'products', userId, productId);

        // Ensure product directory exists
        await fs.mkdir(productDir, { recursive: true });

        // Get file extension from old path
        const extension = path.extname(tempPath);
        const fileName = `${imageId}${extension}`;
        const newPath = path.join(productDir, fileName);

        // Move file
        await fs.rename(oldPath, newPath);

        return {
            id: imageId,
            filePath: `products/${userId}/${productId}/${fileName}`,
            url: `/uploads/products/${userId}/${productId}/${fileName}`,
            mimeType: '', // Will be updated from database
            fileSize: 0, // Will be updated from file stats
        };
    }

    /**
     * Delete image file
     */
    async deleteImage(filePath: string): Promise<void> {
        const fullPath = path.join(this.config.basePath, filePath);
        try {
            await fs.unlink(fullPath);
        } catch (error: any) {
            if (error.code !== 'ENOENT') {
                // Ignore file not found errors
                throw error;
            }
        }
    }

    /**
     * Get image file buffer (for serving)
     */
    async getImageBuffer(filePath: string): Promise<Buffer> {
        const fullPath = path.join(this.config.basePath, filePath);
        return await fs.readFile(fullPath);
    }

    /**
     * Check if image exists
     */
    async imageExists(filePath: string): Promise<boolean> {
        try {
            const fullPath = path.join(this.config.basePath, filePath);
            await fs.access(fullPath);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Clean up temporary images older than specified hours
     */
    async cleanupTempImages(olderThanHours: number = 24): Promise<number> {
        const tempDir = path.join(this.config.basePath, 'temp');
        let deletedCount = 0;

        try {
            const userDirs = await fs.readdir(tempDir);
            const cutoffTime = Date.now() - olderThanHours * 60 * 60 * 1000;

            for (const userDir of userDirs) {
                const userPath = path.join(tempDir, userDir);
                const files = await fs.readdir(userPath);

                for (const file of files) {
                    const filePath = path.join(userPath, file);
                    const stats = await fs.stat(filePath);

                    if (stats.mtime.getTime() < cutoffTime) {
                        await fs.unlink(filePath);
                        deletedCount++;
                    }
                }

                // Remove empty user directory
                const remainingFiles = await fs.readdir(userPath);
                if (remainingFiles.length === 0) {
                    await fs.rmdir(userPath);
                }
            }
        } catch (error) {
            console.error('Error cleaning up temp images:', error);
        }

        return deletedCount;
    }
}

// Create singleton instance
const storageConfig: StorageConfig = {
    basePath: process.env.UPLOAD_PATH || path.join(process.cwd(), 'uploads'),
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
};

export const imageStorage = new ImageStorageService(storageConfig);

