import { initializeDatabase } from './initDb.ts';

async function main() {
  try {
    await initializeDatabase();
    console.log('[DB] Initialization and seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('[DB] Fatal error during initialization:', error);
    process.exit(1);
  }
}

main();

