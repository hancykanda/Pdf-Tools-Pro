/**
 * Upload all past papers from /tmp/opencode/waza_pipeline/cleaned_organized/ to R2
 * and create corresponding database entries.
 *
 * Run with the S3_* variables exported and STORAGE_DRIVER=s3:
 *   set -a; source .env; set +a
 *   STORAGE_DRIVER=s3 npx tsx scripts/upload-pastpapers-to-r2.ts
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/prisma';

// Get a valid user ID for uploads
async function getUserId() {
  const user = await prisma.user.findFirst({
    where: { role: { in: ['ADMIN', 'TEACHER'] } },
    select: { id: true }
  });
  
  if (!user) {
    throw new Error('No admin or teacher user found in database');
  }
  
  return user.id;
}

// R2 configuration
const bucket = process.env.S3_BUCKET;
if (!bucket) throw new Error('S3_BUCKET is required');
if (!process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
  throw new Error('S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required');
}

// Source directory
const sourceDir = '/tmp/opencode/waza_pipeline/cleaned_organized/';

// Function to parse filename and extract metadata
function parseFilename(filePath: string, filename: string) {
  // Extract level from directory path
  const relativePath = path.relative(sourceDir, filePath);
  const parts = relativePath.split(path.sep);
  
  // Determine level (Form X or Standard X)
  let level = '';
  if (parts[0].startsWith('Form ')) {
    level = parts[0];
  } else if (parts[0].startsWith('Standard ')) {
    level = parts[0];
  } else if (parts[0] === 'Other') {
    level = 'Other';
  } else {
    level = parts[0]; // Default to directory name
  }
  
  // Extract subject (second directory level)
  const subject = parts[1] || 'Unknown';
  
  // Extract year (third directory level)
  const year = parts[2] || 'Unknown';
  
  // Extract exam type (fourth directory level)
  const examType = parts[3] || 'Unknown';
  
  // Clean up filename
  const cleanFilename = filename.replace(/_/g, ' ');
  
  // Generate title if not already present
  const title = cleanFilename.replace(/\.(pdf|docx?|xlsx?|pptx?)$/i, '');
  
  // Generate a unique key for the file
  const fileKey = `pastpapers/${randomUUID()}.pdf`;
  
  return {
    level,
    subject,
    year,
    examType,
    title,
    filename: cleanFilename,
    fileKey,
    filePath
  };
}

// Function to walk directory and find all PDF files
async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
      files.push(full);
    }
  }
  
  return files;
}

// Main function
async function main() {
  console.log('Scanning for PDF files...');
  const files = await walk(sourceDir);
  console.log(`Found ${files.length} PDF files to upload`);
  
  let uploaded = 0;
  let skipped = 0;
  
  for (const filePath of files) {
    const filename = path.basename(filePath);
    const relativePath = path.relative(sourceDir, filePath);
    
    try {
      // Parse metadata from filename and path
      const metadata = parseFilename(filePath, filename);
      
      // Read the file
      const fileBuffer = await fs.readFile(filePath);
      
      // Upload to R2 using the storage module
      const { uploadFile } = await import('@/lib/storage');
      await uploadFile(metadata.fileKey, fileBuffer, fileBuffer.length, 'application/pdf');
      
      // Get user ID
      const userId = await getUserId();
      
      // Create database record
      await prisma.pastPaper.create({
        data: {
          id: metadata.fileKey.split('/').pop() || randomUUID(),
          level: metadata.level,
          subject: metadata.subject,
          year: metadata.year === 'Unknown' ? 2025 : parseInt(metadata.year) || 2025,
          title: metadata.title,
          paperUrl: metadata.fileKey,
          paperFileName: metadata.filename,
          paperSize: fileBuffer.length,
          uploader: {
            connect: {
              id: userId
            }
          },
          createdAt: new Date(),
          updatedAt: new Date()
        }
      });
      
      uploaded++;
      console.log(`  [ok] ${relativePath} -> ${metadata.level}/${metadata.subject}/${metadata.year}/${metadata.examType}/${metadata.title}`);
      
      // Small delay to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      skipped++;
      console.error(`  [error] ${relativePath}:`, error instanceof Error ? error.message : 'Unknown error');
    }
  }
  
  console.log(`Uploaded ${uploaded} past papers to R2 and created database records`);
  console.log(`Skipped ${skipped} files due to errors`);
}

main().catch((err) => {
  console.error('Upload failed:', err);
  process.exit(1);
});