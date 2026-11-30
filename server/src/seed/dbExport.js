require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { DB_DIR, COLLECTION_MODELS, serializeDoc } = require('./ejson');

async function main() {
  await connectDB();
  console.log(`Exporting database "${mongoose.connection.name}" to ${DB_DIR}...`);

  fs.mkdirSync(DB_DIR, { recursive: true });

  for (const { name, model } of COLLECTION_MODELS) {
    const docs = await model.find().lean();
    const serialized = docs.map(serializeDoc);
    const outPath = path.join(DB_DIR, `${name}.json`);
    // Compact JSON (no pretty-print) to keep exported files small.
    fs.writeFileSync(outPath, JSON.stringify(serialized), 'utf8');
    const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`  ${name}.json: ${docs.length} docs (${kb} KB)`);
  }

  await mongoose.disconnect();
  console.log('Export complete.');
}

main().catch(async err => {
  console.error('Export failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
