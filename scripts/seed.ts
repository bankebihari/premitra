/**
 * Seeds the accounts and baseline data needed to use the app.
 *
 *   npm run seed
 *
 * Safe to run repeatedly: it updates existing rows instead of duplicating them.
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Settings } from "@/models/Settings";
import { Plan } from "@/models/Plan";
import { Series } from "@/models/Series";
import { Test } from "@/models/Test";
import { plans as planContent } from "@/content/plans";
import { seriesList as seriesContent } from "@/content/series";
import { site } from "@/content/site";

async function upsertUser(opts: {
  name: string;
  email: string;
  password: string;
  role: "USER" | "ADMIN";
  phone?: string;
}) {
  const email = opts.email.toLowerCase();
  const passwordHash = await bcrypt.hash(opts.password, 12);
  const existing = await User.findOne({ email }).select("_id");

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name: opts.name,
          role: opts.role,
          passwordHash,
          isBlocked: false,
          phone: opts.phone ?? null,
        },
        $addToSet: { providers: "credentials" },
      },
    );
    console.log(`  updated  ${email.padEnd(20)} role=${opts.role}`);
    return;
  }

  await User.create({
    name: opts.name,
    email,
    passwordHash,
    role: opts.role,
    phone: opts.phone ?? null,
    providers: ["credentials"],
  });
  console.log(`  created  ${email.padEnd(20)} role=${opts.role}`);
}

async function main() {
  console.log("Connecting to MongoDB…");
  await dbConnect();
  console.log(`Connected to database: ${mongoose.connection.name}\n`);

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@gmail.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const testEmail = process.env.SEED_TEST_EMAIL || "test@gmail.com";
  const testPassword = process.env.SEED_TEST_PASSWORD;

  if (!adminPassword || !testPassword) {
    throw new Error(
      "SEED_ADMIN_PASSWORD and SEED_TEST_PASSWORD must be set in .env.local",
    );
  }

  console.log("Accounts:");
  await upsertUser({
    name: "Administrator",
    email: adminEmail,
    password: adminPassword,
    role: "ADMIN",
  });
  await upsertUser({
    name: "Test Student",
    email: testEmail,
    password: testPassword,
    role: "USER",
  });

  console.log("\nSettings:");
  const settings = await Settings.findOneAndUpdate(
    { key: "site" },
    {
      $setOnInsert: {
        key: "site",
        brandName: site.name,
        whatsappNumber: site.whatsappNumber,
        supportEmail: site.supportEmail,
        phoneDisplay: site.phoneDisplay,
        addressLine: site.addressLine,
        upiId: "",
        upiName: "",
      },
    },
    { upsert: true, new: true },
  );
  console.log(`  site settings ready (brand: ${settings.brandName})`);

  console.log("\nPlans:");
  for (const [index, plan] of planContent.entries()) {
    const result = await Plan.findOneAndUpdate(
      { slug: plan.id },
      {
        $set: {
          slug: plan.id,
          name: plan.name,
          price: plan.price,
          mrp: plan.mrp,
          durationDays: plan.durationDays,
          tagline: plan.tagline,
          features: [...plan.features],
          popular: Boolean(plan.popular),
          allAccess: Boolean(plan.allAccess),
          isActive: true,
          order: index,
        },
      },
      { upsert: true, new: true },
    );
    console.log(`  ${result.name.padEnd(18)} ₹${result.price} / ${result.durationDays}d`);
  }

  /*
    Hide any plan that is no longer in the content file. Deactivated rather
    than deleted, because existing subscriptions point at these rows and the
    sales history should survive a price change.
  */
  const keep = planContent.map((p) => p.id);
  const retired = await Plan.updateMany(
    { slug: { $nin: keep }, isActive: true },
    { $set: { isActive: false } },
  );
  if (retired.modifiedCount > 0) {
    console.log(`  (${retired.modifiedCount} old plan(s) hidden)`);
  }

  // --- Series and its tests -------------------------------------------------
  console.log("\nSeries:");
  const content = seriesContent[0];

  const series = await Series.findOneAndUpdate(
    { slug: content.slug },
    {
      $set: {
        slug: content.slug,
        title: content.title,
        exam: content.exam,
        summary: content.summary,
        description: content.description.join("\n\n"),
        language: content.language,
        isPublished: true,
        order: 0,
      },
    },
    { upsert: true, new: true },
  );
  console.log(`  ${series.title}`);

  console.log("\nTests:");
  let created = 0;
  let updated = 0;
  let order = 0;

  for (const section of content.sections) {
    for (const test of section.tests) {
      order += 1;
      const existing = await Test.findOne({ seriesId: series._id, title: test.title });

      const payload = {
        seriesId: series._id,
        title: test.title,
        stage: section.name,
        durationMinutes: test.minutes,
        marksPerQuestion: 1,
        // BPSC TRE has no negative marking — the engine must score it that way.
        negativeMarks: 0,
        isFree: Boolean(test.free),
        isPublished: true,
        order,
      };

      if (existing) {
        // Do not touch questionCount: it is maintained by the import tool.
        await Test.updateOne({ _id: existing._id }, { $set: payload });
        updated += 1;
      } else {
        await Test.create({ ...payload, questionCount: 0 });
        created += 1;
      }
    }
  }
  console.log(`  ${created} created, ${updated} updated (${order} total)`);

  console.log("\nDone.\n");
  console.log("Log in at http://localhost:3000/login");
  console.log(`  Admin   ${adminEmail}`);
  console.log(`  Student ${testEmail}`);
  console.log("\nChange both passwords before this is reachable from the internet.");
}

main()
  .catch((error) => {
    console.error("\nSeed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
