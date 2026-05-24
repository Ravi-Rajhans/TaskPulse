const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env if present
const serverDir = __dirname;
const envPath = path.join(serverDir, '.env');

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const schemaPath = path.join(serverDir, 'prisma', 'schema.prisma');
let schemaContent = fs.readFileSync(schemaPath, 'utf8');

// Determine database URL from process.env (Railway will pass it)
const databaseUrl = process.env.DATABASE_URL || '';

let provider = 'sqlite';
let finalDbUrl = databaseUrl;

if (databaseUrl.startsWith('postgres://') || databaseUrl.startsWith('postgresql://')) {
  provider = 'postgresql';
  console.log('Database URL is PostgreSQL. Configuring Prisma for PostgreSQL...');
} else {
  provider = 'sqlite';
  if (!databaseUrl) {
    // Write default local SQLite URL to .env if not set
    finalDbUrl = 'file:./dev.db';
    if (!fs.existsSync(envPath)) {
      fs.writeFileSync(envPath, 'DATABASE_URL="file:./dev.db"\nJWT_SECRET="super-secret-key-12345"\nNODE_ENV="development"\nPORT=5000\n');
      console.log('Created local .env file with SQLite database URL.');
    }
  }
  console.log('Database URL is SQLite. Configuring Prisma for SQLite...');
}

// Replace the datasource block in schema.prisma
const datasourceRegex = /datasource db \{[\s\S]*?\}/;
const newDatasource = `datasource db {
  provider = "${provider}"
  url      = env("DATABASE_URL")
}`;

schemaContent = schemaContent.replace(datasourceRegex, newDatasource);
fs.writeFileSync(schemaPath, schemaContent);

console.log(`Prisma schema successfully updated to use provider: ${provider}`);
