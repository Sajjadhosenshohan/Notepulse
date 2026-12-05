import mongoose from "mongoose";
import config from "../../config";
import { UserRole } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";

// Strip any "$" operator keys from query filters, which blocks NoSQL injection
// such as {"email": {"$ne": null"}} reaching the database.
mongoose.set("sanitizeFilter", true);

// One shared connection per process, reused by every request. Safe to call many times.
let connecting: Promise<typeof mongoose> | null = null;

export const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) return;

  if (!connecting) {
    connecting = mongoose
      .connect(config.mongo.uri, {
        maxPoolSize: config.mongo.max_pool_size,
        minPoolSize: config.mongo.min_pool_size,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
      })
      .then((conn) => {
        console.log(`✅ MongoDB connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((err) => {
        connecting = null; // allow a retry on the next request
        throw err;
      });
  }
  await connecting;
};

// Creates the super admin from env vars only when no admin exists yet.
export const seedSuperAdmin = async (): Promise<void> => {
  const { name, email, password } = config.super_admin;

  if (!email || !password) {
    console.warn("⚠️  SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set, skipping super admin seed");
    return;
  }

  if (password.length < 8) {
    console.warn("⚠️  SUPER_ADMIN_PASSWORD must be at least 8 characters, skipping super admin seed");
    return;
  }

  const adminExists = await User.exists({ role: UserRole.ADMIN });
  if (adminExists) return;

  // The User model hashes the password on save
  await User.create({ name, email, password, role: UserRole.ADMIN });
  console.log("🦸 Super admin created successfully");
};
