import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'fs';
import { execSync } from 'child_process';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🚀 Setting up LinkedIn Voyager Proxy Backend...\n');

// Check if .env exists
const envPath = join(rootDir, '.env');
const envExamplePath = join(rootDir, 'env.example');

if (!existsSync(envPath)) {
  console.log('📄 Creating .env file from env.example...');
  copyFileSync(envExamplePath, envPath);
  console.log('✅ Created .env file\n');
} else {
  console.log('ℹ️  .env file already exists, skipping...\n');
}

// Generate encryption key if not present
const envContent = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
if (!envContent.includes('ENCRYPTION_KEY=') || envContent.includes('your_32_byte_hex_encryption_key_here')) {
  console.log('🔐 Generating encryption key...');
  const key = crypto.randomBytes(32);
  const hexKey = key.toString('hex');
  
  let newEnvContent = envContent;
  if (newEnvContent.includes('ENCRYPTION_KEY=your_32_byte_hex_encryption_key_here')) {
    newEnvContent = newEnvContent.replace(
      'ENCRYPTION_KEY=your_32_byte_hex_encryption_key_here',
      `ENCRYPTION_KEY=${hexKey}`
    );
  } else {
    newEnvContent += `\nENCRYPTION_KEY=${hexKey}\n`;
  }
  
  writeFileSync(envPath, newEnvContent);
  console.log('✅ Encryption key generated and added to .env\n');
} else {
  console.log('ℹ️  Encryption key already exists in .env\n');
}

console.log('✅ Setup complete!\n');
console.log('📝 Next steps:');
console.log('   1. Review .env file and adjust settings if needed');
console.log('   2. Run: npm install');
console.log('   3. Run: npm run dev\n');

