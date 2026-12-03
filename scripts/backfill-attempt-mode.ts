/**
 * Stamps mode: "TEST" onto attempts created before practice sets existed.
 *
 *   npx tsx --env-file=.env.local scripts/backfill-attempt-mode.ts
 *
 * A schema default only applies to documents written after it is added, so
 * every attempt made before the practice and daily-quiz work has no mode at
 * all. The queries behind ranking, the leaderboard and the performance page
 * all match on mode: "TEST", which means those older attempts would silently
 * drop out of a student's history and out of every leaderboard.
 *
 * Every attempt that predates this had a required testId, so they are all
 * test attempts by definition — there is nothing to decide, only to fill in.
 *
 * Safe to run repeatedly: it only touches documents with no mode set.
 */
import mongoose from "mongoose";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set.");

  await mongoose.connect(uri, { dbName: "mcq-quiz" });
  const attempts = mongoose.connection.db!.collection("attempts");

  const missing = await attempts.countDocuments({ mode: { $exists: false } });
  console.log(`attempts with no mode: ${missing}`);

  if (missing > 0) {
    const result = await attempts.updateMany(
      { mode: { $exists: false } },
      { $set: { mode: "TEST" } },
    );
    console.log(`stamped mode: "TEST" on ${result.modifiedCount}`);
  }

  // The same blind spot applies to the fields the leaderboard sorts on.
  const noTime = await attempts.updateMany(
    { totalTimeSec: { $exists: false } },
    { $set: { totalTimeSec: 0 } },
  );
  console.log(`filled totalTimeSec on ${noTime.modifiedCount}`);

  const noList = await attempts.updateMany(
    { questionIds: { $exists: false } },
    { $set: { questionIds: [] } },
  );
  console.log(`filled questionIds on ${noList.modifiedCount}`);

  console.log(`left without a mode: ${await attempts.countDocuments({ mode: { $exists: false } })}`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
