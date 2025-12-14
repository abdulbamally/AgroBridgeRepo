# Image Storage Implementation Steps

## Step 1: Update Database Schema

**Note:** No additional dependencies needed! We use Node.js built-in `crypto.randomUUID()`.

## Step 2: Update Database Schema

Create a migration to update the `Images` table:

```prisma
model Images {
  id        String   @id @default(uuid())
  filePath  String   // Changed from: data Bytes
  url       String?  // New field for public URL
  isActive  Boolean  @default(false)
  mimeType  String   @default("image/jpeg")
  fileSize  Int?     // New field for file size in bytes
  productId String?
  product   Product? @relation(fields: [productId], references: [id])
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Run migration:
```bash
npx prisma migrate dev --name update_image_storage_to_filesystem
```

## Step 3: Add Environment Variable

Add to `.env`:
```
UPLOAD_PATH=./uploads
```

Add to `.gitignore`:
```
uploads/
```

## Step 4: Copy Storage Service

The `imageStorage.service.ts` is already created and ready to use!

## Step 5: Update Image Controller

1. Copy `image.controller.v2.ts.example` to `image.controller.ts`
2. Update product creation to move images from temp to product directory

## Step 6: Update Product Controller

In `product.controller.ts`, after creating product:

```typescript
// After product creation, move images from temp to product directory
import { moveImagesToProduct } from '../controllers/image.controller';

// In createProduct function, after product is created:
await moveImagesToProduct(imageIds, req.user.id, product.id);
```

## Step 7: Add Static File Serving

In `src/index.ts`, add:

```typescript
import express from 'express';
import path from 'path';

// Serve uploaded files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
```

## Step 8: Add Cleanup Job (Optional)

Create a cron job or scheduled task to clean up old temp images:

```typescript
// In src/index.ts or separate file
setInterval(async () => {
  const deleted = await imageStorage.cleanupTempImages(24); // Delete after 24 hours
  console.log(`Cleaned up ${deleted} temporary images`);
}, 60 * 60 * 1000); // Run every hour
```

## Step 9: Migration Script for Existing Images

Create a script to migrate existing database images to file system:

```typescript
// scripts/migrate-images-to-fs.ts
// This script reads images from database and saves them to file system
```

## Testing Checklist

- [ ] Upload single image
- [ ] Upload multiple images
- [ ] Create product with images
- [ ] View product images
- [ ] Delete product (should delete images)
- [ ] Test file size limits
- [ ] Test invalid file types
- [ ] Test cleanup of temp images

## Future: Google Cloud Storage Migration

When ready to migrate to GCS:

1. Install `@google-cloud/storage`
2. Create new service: `gcsStorage.service.ts` implementing same interface
3. Update `imageStorage.service.ts` to use GCS instead of file system
4. Run migration script to upload existing files to GCS
5. Update URLs in database

The abstraction layer makes this migration seamless!

