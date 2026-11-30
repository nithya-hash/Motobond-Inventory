require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { DB_DIR, BATCH_SIZE, COLLECTION_MODELS, deserializeDoc } = require('./ejson');

async function main() {
  const isReset = process.argv.includes('--reset');
  await connectDB();

  const dbName = mongoose.connection.name;
  console.log(`Target database: ${dbName}`);

  if (!fs.existsSync(DB_DIR)) {
    console.error(`Aborted: export folder not found at ${DB_DIR}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  // Refuse to run on a non-empty database unless --reset is passed.
  if (!isReset) {
    for (const { name, model } of COLLECTION_MODELS) {
      const count = await model.countDocuments();
      if (count > 0) {
        console.error(
          `Aborted: collection "${name}" in "${dbName}" is not empty (${count} docs). ` +
          'Run with --reset to drop and re-import.'
        );
        await mongoose.disconnect();
        process.exit(1);
      }
    }
  } else {
    console.log('Dropping existing app collections...');
    const db = mongoose.connection.db;
    for (const { name, model } of COLLECTION_MODELS) {
      try {
        await db.dropCollection(name);
      } catch (err) {
        if (err.code !== 26 && err.codeName !== 'NamespaceNotFound') throw err;
      }
      await model.createIndexes();
    }
  }

  for (const { name, model } of COLLECTION_MODELS) {
    const filePath = path.join(DB_DIR, `${name}.json`);
    if (!fs.existsSync(filePath)) {
      console.log(`  Skipping ${name}.json (not found)`);
      continue;
    }
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const docs = raw.map(deserializeDoc);
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      await model.collection.insertMany(docs.slice(i, i + BATCH_SIZE));
    }
    console.log(`  Imported ${name}: ${docs.length} docs`);
  }

  await mongoose.disconnect();
  console.log('Import complete.');
}

main().catch(async err => {
  console.error('Import failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
