// Object storage behind one small interface.
//   S3_BUCKET empty → files in .data/objects (local development)
//   S3_BUCKET set   → any S3-compatible service (AWS S3, Cloudflare R2, Backblaze B2, MinIO…)
import fs from "node:fs/promises";
import path from "node:path";

export interface ObjectStore {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}

function localStore(): ObjectStore {
  const root = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "objects");
  const file = (key: string) => path.join(root, key.replace(/[^a-zA-Z0-9._/-]/g, "_"));
  return {
    async put(key, body) {
      await fs.mkdir(path.dirname(file(key)), { recursive: true });
      await fs.writeFile(file(key), body);
    },
    async get(key) {
      try {
        return await fs.readFile(file(key));
      } catch {
        return null;
      }
    },
    async delete(key) {
      await fs.rm(file(key), { force: true });
    },
  };
}

async function s3Store(bucket: string): Promise<ObjectStore> {
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: process.env.S3_ACCESS_KEY_ID ? { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "" } : undefined,
  });
  return {
    async put(key, body, contentType) {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    },
    async get(key) {
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return res.Body ? await res.Body.transformToByteArray() : null;
      } catch (e) {
        if ((e as { name?: string }).name === "NoSuchKey") return null;
        throw e;
      }
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

const g = globalThis as unknown as { __mfpStore?: Promise<ObjectStore> };
export function getStore(): Promise<ObjectStore> {
  if (!g.__mfpStore) {
    const bucket = process.env.S3_BUCKET;
    g.__mfpStore = bucket ? s3Store(bucket) : Promise.resolve(localStore());
  }
  return g.__mfpStore;
}
