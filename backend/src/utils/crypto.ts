import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16; // For AES, this is always 16

// Helper to get the key. Ensure it's 32 bytes (256 bits)
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error('ENCRYPTION_KEY environment variable is not set');
  }
  // If the key is hex string 64 chars, parse it. If it's a raw string, hash it to 32 bytes or ensure length.
  // For safety/simplicity in this context, we'll assume it's provided as a 32-byte string or hex. 
  // A common pattern is to use a hex string. 
  if (key.length === 64) {
    return Buffer.from(key, 'hex');
  }
  if (key.length === 32) {
    return Buffer.from(key);
  }
  // Fallback: Hash whatever passphrase is provided to get 32 bytes
  return crypto.createHash('sha256').update(key).digest();
}

export interface EncryptedData {
  iv: string;
  content: string;
}

export const encrypt = (text: string): EncryptedData => {
  // INITIALIZATION VECTOR
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);

  return {
    iv: iv.toString('hex'),
    content: encrypted.toString('hex'),
  };
};

export const decrypt = (hash: EncryptedData): string => {
  const key = getEncryptionKey();
  const iv = Buffer.from(hash.iv, 'hex');
  const encryptedText = Buffer.from(hash.content, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted.toString();
};

export const generateHMAC = (text: string): string => {
  const key = getEncryptionKey();
  const hmac = crypto.createHmac('sha256', key);
  hmac.update(text);
  return hmac.digest('hex');
};
