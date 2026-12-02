import mongoose from "mongoose";

/*
  The URI is read lazily, inside the connect call. This used to throw at
  module scope, which broke `next build`: the build imports every route
  module to collect its configuration, so any build without MONGODB_URI in
  the environment failed on the first API route it touched. Only the
  connection genuinely needs the value, so the check belongs there.
*/
function requireMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local locally, or to the " +
        "host environment variables when deployed.",
    );
  }
  return uri;
}

/**
 * Next.js hot-reloads modules in development, which would otherwise open a new
 * connection on every reload until Atlas refuses them. Cache the connection on
 * globalThis so reloads reuse it.
 */
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as { _mongoose?: MongooseCache };

const cached: MongooseCache = globalForMongoose._mongoose ?? {
  conn: null,
  promise: null,
};
globalForMongoose._mongoose = cached;

export async function dbConnect() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(requireMongoUri(), {
      bufferCommands: false,
      // Kept short on purpose: when Atlas is unreachable the user is sitting in
      // front of a spinner, and a fast clear failure beats a long vague one.
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Clear the failed promise so the next request retries instead of
    // permanently reusing a rejected connection.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
