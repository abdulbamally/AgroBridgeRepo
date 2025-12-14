# Image Storage Strategy - Pre-Google Cloud Storage

## Current State
- Images are stored as binary data (ByteA) in PostgreSQL database
- Using Multer with memory storage
- Not scalable for production

## Recommended Approach: Local File System Storage

### Why Local File System First?
1. **Easy Migration**: Structure can be easily migrated to GCS later
2. **No Additional Costs**: No cloud storage fees during development
3. **Fast Development**: Quick to implement and test
4. **Same API Pattern**: Same interface can be used for GCS later

## Implementation Strategy

### 1. Directory Structure
```
agrobridge-server/
├── uploads/
│   ├── products/
│   │   ├── {userId}/
│   │   │   ├── {productId}/
│   │   │   │   ├── {imageId}.jpg
│   │   │   │   └── {imageId}_thumb.jpg (optional thumbnails)
│   ├── profiles/
│   │   └── {userId}/
│   │       └── avatar.jpg
│   └── temp/ (for temporary uploads before product creation)
│       └── {userId}/
│           └── {imageId}.jpg
```

### 2. Database Schema Update
Keep the `Images` table but change `data` field to store file path instead:

```prisma
model Images {
  id        String   @id @default(uuid())
  filePath  String   // Store path like: "products/{userId}/{productId}/{imageId}.jpg"
  url       String?  // For future GCS URL
  isActive  Boolean  @default(false)
  mimeType  String   @default("image/jpeg")
  fileSize  Int?     // Size in bytes
  productId String?
  product   Product? @relation(fields: [productId], references: [id])
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 3. File Naming Convention
- Use UUIDs for filenames to avoid conflicts
- Include original extension: `{uuid}.{ext}`
- Example: `a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg`

### 4. Security Considerations
- Validate file types (only allow: jpg, jpeg, png, webp)
- Validate file sizes (max 10MB per image)
- Sanitize filenames
- Use proper MIME type validation
- Implement rate limiting for uploads
- Store uploads outside public web root

### 5. Image Processing (Optional but Recommended)
- Resize images to max dimensions (e.g., 1920x1080)
- Generate thumbnails (e.g., 300x300)
- Compress images to reduce storage
- Use libraries like `sharp` or `jimp`

## Migration Path to Google Cloud Storage

When ready to migrate to GCS:
1. Keep the same file path structure
2. Replace file system writes with GCS bucket uploads
3. Store GCS public URLs in the `url` field
4. Keep `filePath` for reference
5. Gradually migrate existing files

## Code Structure Recommendation

```
src/
├── services/
│   ├── imageStorage.service.ts  // Abstract storage interface
│   └── imageProcessing.service.ts // Image resizing/compression
├── controllers/
│   └── image.controller.ts      // Updated to use storage service
└── config/
    └── storage.config.ts        // Storage configuration
```

## Benefits of This Approach
1. **Scalable**: Easy to switch to cloud storage
2. **Maintainable**: Clear separation of concerns
3. **Testable**: Can test with local files
4. **Flexible**: Can support multiple storage backends
5. **Performance**: Files served directly by web server or CDN

## Next Steps
1. Implement local file system storage
2. Add image processing (resize, compress)
3. Update database schema
4. Create storage service abstraction
5. Test thoroughly
6. Plan GCS migration when ready

