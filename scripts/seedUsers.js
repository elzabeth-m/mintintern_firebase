// scripts/seedUsers.js
import admin from "firebase-admin";
import { readFileSync } from "fs";

const serviceAccount = JSON.parse(
  readFileSync("./serviceAccountKey.json", "utf-8")
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const auth = admin.auth();

async function seed() {
  const accounts = [
    {
      email: "admin@mintintern.com",
      password: "@Admin123#",
      name: "Admin User",
      role: "Admin",
      approved: true,
      status: "active",
    },
    {
      email: "supervisor@mintintern.com",
      password: "@Supervisor123#",
      name: "Supervisor User",
      role: "Supervisor",
      approved: true,
      status: "active",
    },
  ];

  for (const u of accounts) {
    try {
      // 👉 Step 1: Try to fetch user by email
      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(u.email);
        console.log(`ℹ️ User already exists: ${u.email}`);
      } catch (err) {
        if (err.code === "auth/user-not-found") {
          // 👉 Step 2: Create if not found
          userRecord = await auth.createUser({
            email: u.email,
            password: u.password,
            displayName: u.name,
          });
          console.log(`✅ Created new user: ${u.email}`);
        } else {
          throw err; // rethrow unexpected errors
        }
      }

      // 👉 Step 3: Ensure Firestore has their info
      await db.collection("users").doc(userRecord.uid).set(
        {
          name: u.name,
          email: u.email,
          role: u.role,
          approved: u.approved,
          status: u.status,
        },
        { merge: true } // merge so we don't overwrite everything
      );

      console.log(`✅ Synced Firestore for: ${u.email}`);
    } catch (err) {
      console.error(`❌ Error seeding ${u.email}:`, err.message);
    }
  }
}

seed().then(() => {
  console.log("🎉 Done seeding.");
  process.exit(0);
});

