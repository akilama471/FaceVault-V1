import { users, encryptedFiles, type User, type InsertUser, type EncryptedFile, type InsertFile } from "@shared/schema";
import { db } from "./db";
import { eq, and, lt, sql } from "drizzle-orm";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  setRecoveryOTP(userId: string, otp: string, expiry: Date): Promise<User>;
  clearRecoveryOTP(userId: string): Promise<User>;
  incrementRecoveryAttempts(userId: string): Promise<User>;
  
  // File operations
  createFile(file: InsertFile): Promise<EncryptedFile>;
  getFile(id: string, userId: string): Promise<EncryptedFile | undefined>;
  getUserFiles(userId: string): Promise<EncryptedFile[]>;
  updateFileAccess(id: string, userId: string): Promise<void>;
  deleteFile(id: string, userId: string): Promise<void>;
  getExpiredFiles(): Promise<EncryptedFile[]>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async setRecoveryOTP(userId: string, otp: string, expiry: Date): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        recoveryOTP: otp, 
        recoveryOTPExpiry: expiry,
        recoveryAttempts: 0,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async clearRecoveryOTP(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        recoveryOTP: null, 
        recoveryOTPExpiry: null,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async incrementRecoveryAttempts(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        recoveryAttempts: sql<number>`${users.recoveryAttempts} + 1`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async createFile(file: InsertFile): Promise<EncryptedFile> {
    const [encryptedFile] = await db
      .insert(encryptedFiles)
      .values(file)
      .returning();
    return encryptedFile;
  }

  async getFile(id: string, userId: string): Promise<EncryptedFile | undefined> {
    const [file] = await db
      .select()
      .from(encryptedFiles)
      .where(and(eq(encryptedFiles.id, id), eq(encryptedFiles.userId, userId)));
    return file;
  }

  async getUserFiles(userId: string): Promise<EncryptedFile[]> {
    return await db
      .select()
      .from(encryptedFiles)
      .where(eq(encryptedFiles.userId, userId))
      .orderBy(encryptedFiles.createdAt);
  }

  async updateFileAccess(id: string, userId: string): Promise<void> {
    await db
      .update(encryptedFiles)
      .set({ lastAccessed: new Date() })
      .where(and(eq(encryptedFiles.id, id), eq(encryptedFiles.userId, userId)));
  }

  async deleteFile(id: string, userId: string): Promise<void> {
    await db
      .delete(encryptedFiles)
      .where(and(eq(encryptedFiles.id, id), eq(encryptedFiles.userId, userId)));
  }

  async getExpiredFiles(): Promise<EncryptedFile[]> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    return await db
      .select()
      .from(encryptedFiles)
      .where(
        and(
          eq(encryptedFiles.autoDelete, true),
          lt(encryptedFiles.lastAccessed, thirtyDaysAgo)
        )
      );
  }
}

export const storage = new DatabaseStorage();