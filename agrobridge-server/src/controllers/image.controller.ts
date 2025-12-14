// src/controllers/image.controller.ts
import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import multer from 'multer';
import { CustomRequest } from "../middlewares/authenticateToken";


// Multer setup to store files in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB file size limit
});

export const uploadImage = [
  upload.single('image'), // Use multer middleware to handle a single image
  async (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    try {
      // Create a new Image record in the database with the file data
      const imageRecord = await prisma.images.create({
        data: {
          data: req.file.buffer, // Save the image buffer
          mimeType: req.file.mimetype,
          isActive: false, // Mark as inactive until the product is created
        },
      });

      // Return the ID of the new image record to the frontend
      res.status(200).json({ imageId: imageRecord.id });
    } catch (error: any) {
      console.error('Error uploading image:', error);
      res.status(500).json({ message: 'Failed to upload image.', error: error.message });
    }
  }
];

export const getImage = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const image = await prisma.images.findUnique({
      where: { id },
    });

    if (!image || !image.data) {
      return res.status(404).json({ message: 'Image not found.' });
    }

    // Set the content type header for the image.
    res.writeHead(200, {
      'Content-Type': image.mimeType, // Use the actual MIME type from the database
      'Content-Length': image.data.length,
    });
    res.end(image.data);

  } catch (error: any) {
    console.error('Error fetching image:', error);
    res.status(500).json({ message: 'Failed to fetch image.', error: error.message });
  }
};