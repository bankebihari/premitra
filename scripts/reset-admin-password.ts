/**
 * Lists every admin account in the database, then sets a new password on one.
 *
 *   npm run reset-admin                      # list admins only
 *   npm run reset-admin -- <email> <password>  # set that admin's password
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";

async function main() {
  const [email, password] = process.argv.slice(2);

  await dbConnect();
  console.log(`Connected to database: ${mongoose.connection.name}\n`);

  const users = await User.find({})
    .select("name email role isBlocked providers passwordHash lastLoginAt")
    .lean();

  console.log(`Accounts in database (${users.length}):`);
  for (const u of users) {
    console.log(
      `  ${u.role.padEnd(5)} ${String(u.email).padEnd(30)} ` +
        `password=${u.passwordHash ? "set" : "none"} ` +
        `blocked=${u.isBlocked} providers=[${(u.providers ?? []).join(",")}]`,
    );
  }

  if (!email || !password) {
    console.log("\nNo email/password given — nothing changed.");
    console.log('Run: npm run reset-admin -- "<email>" "<newPassword>"');
    await mongoose.disconnect();
    return;
  }

  const target = email.toLowerCase();
  const existing = await User.findOne({ email: target }).select("_id role");
  if (!existing) {
    throw new Error(`No account found for ${target}`);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.updateOne(
    { _id: existing._id },
    {
      $set: {
        passwordHash,
        isBlocked: false,
        mustChangePassword: false,
        role: "ADMIN",
      },
      $addToSet: { providers: "credentials" },
    },
  );

  console.log(`\nPassword reset for ${target} (role=ADMIN).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
