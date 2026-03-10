import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  faceEnrolled: boolean("face_enrolled").default(false),
  wrappedPrivateKey: text("wrapped_private_key"), // Encrypted private key
  publicKey: text("public_key"), // Public key for file encryption
  recoveryOTP: text("recovery_otp"), // OTP for account recovery
  recoveryOTPExpiry: timestamp("recovery_otp_expiry"), // Expiry time for OTP
  recoveryAttempts: integer("recovery_attempts").default(0), // Number of recovery attempts
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const encryptedFiles = pgTable("encrypted_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  description: text("description"),
  encryptedAESKey: text("encrypted_aes_key").notNull(), // AES key encrypted with user's public key
  fileIv: text("file_iv").notNull(), // IV used for file encryption  
  autoDelete: boolean("auto_delete").default(false),
  lastAccessed: timestamp("last_accessed").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  firstName: true,
  lastName: true,
});

export const insertFileSchema = createInsertSchema(encryptedFiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertFile = z.infer<typeof insertFileSchema>;
export type EncryptedFile = typeof encryptedFiles.$inferSelect;