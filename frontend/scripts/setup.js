import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🚀 Setting up LinkedIn Voyager Proxy Frontend...\n');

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

console.log('✅ Setup complete!\n');
console.log('📝 Next steps:');
console.log('   1. Review .env file and adjust API_BASE_URL if needed');
console.log('   2. Run: npm install');
console.log('   3. Run: npm run dev\n');

