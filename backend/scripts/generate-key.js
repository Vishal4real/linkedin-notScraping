import crypto from 'crypto';

/**
 * Generate a 32-byte (256-bit) encryption key for AES-256-GCM
 * This script generates a secure random key for the ENCRYPTION_KEY environment variable
 */

const key = crypto.randomBytes(32);
const hexKey = key.toString('hex');

console.log('\n🔐 Generated Encryption Key:\n');
console.log(hexKey);
console.log('\n📝 Add this to your .env file as:');
console.log(`ENCRYPTION_KEY=${hexKey}\n`);
console.log('⚠️  Keep this key secure and never commit it to version control!\n');

