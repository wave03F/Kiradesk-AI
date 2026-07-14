import { Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';

/**
 * Local filesystem storage (S3/MinIO-compatible interface).
 * Swap the read/write internals for an S3 client using config.s3.* when
 * deploying to object storage - the public API stays the same.
 */
@Injectable()
export class UploadService {
  private readonly baseDir = join(process.cwd(), 'uploads');

  private async ensureDir() {
    await fs.mkdir(this.baseDir, { recursive: true });
  }

  async save(file: Express.Multer.File): Promise<{ fileKey: string; fileName: string; size: number; mimeType: string }> {
    await this.ensureDir();
    const key = `${randomUUID()}${extname(file.originalname)}`;
    await fs.writeFile(join(this.baseDir, key), file.buffer);
    return {
      fileKey: key,
      fileName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
    };
  }

  async read(fileKey: string): Promise<Buffer> {
    return fs.readFile(join(this.baseDir, fileKey));
  }

  async remove(fileKey: string): Promise<void> {
    try {
      await fs.unlink(join(this.baseDir, fileKey));
    } catch {
      /* ignore missing */
    }
  }

  path(fileKey: string) {
    return join(this.baseDir, fileKey);
  }
}
