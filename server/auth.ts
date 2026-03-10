import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Generate a 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP via email (placeholder implementation)
async function sendOTPEmail(email: string, otp: string): Promise<void> {
  // In a real implementation, you would use an email service like Nodemailer
  console.log(`Sending OTP ${otp} to ${email}`);
  // For now, we'll just log it
  // In production, implement with actual email service
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      const user = await storage.getUserByUsername(username);
      if (!user || !(await comparePasswords(password, user.password))) {
        return done(null, false);
      } else {
        return done(null, user);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  app.post("/api/register", async (req, res, next) => {
    const existingUser = await storage.getUserByUsername(req.body.username);
    if (existingUser) {
      return res.status(400).send("Username already exists");
    }

    const user = await storage.createUser({
      ...req.body,
      password: await hashPassword(req.body.password),
    });

    req.login(user, (err) => {
      if (err) return next(err);
      // Send the user object in the response
      res.status(201).json(user);
    });
  });

  app.post("/api/login", passport.authenticate("local"), (req, res) => {
    res.status(200).json(req.user);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // Request password reset
  app.post("/api/recovery/request", async (req, res) => {
    try {
      const { email } = req.body;
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        // Don't reveal if user exists or not for security
        return res.status(200).json({ message: "If account exists, recovery instructions sent" });
      }

      // Check if user has exceeded recovery attempts
      if (user.recoveryAttempts && user.recoveryAttempts >= 5) {
        return res.status(429).json({ message: "Too many recovery attempts. Contact support." });
      }

      // Generate OTP
      const otp = generateOTP();
      const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

      // Store OTP
      await storage.setRecoveryOTP(user.id, otp, expiry);

      // Send OTP via email
      await sendOTPEmail(email, otp);

      res.status(200).json({ message: "If account exists, recovery instructions sent" });
    } catch (error) {
      console.error("Recovery request error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Verify OTP and reset password
  app.post("/api/recovery/verify", async (req, res) => {
    try {
      const { email, otp, newPassword } = req.body;
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        return res.status(400).json({ message: "Invalid request" });
      }

      // Check if user has exceeded recovery attempts
      if (user.recoveryAttempts && user.recoveryAttempts >= 5) {
        return res.status(429).json({ message: "Too many recovery attempts. Contact support." });
      }

      // Check if OTP exists and is valid
      if (!user.recoveryOTP || !user.recoveryOTPExpiry) {
        await storage.incrementRecoveryAttempts(user.id);
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }

      // Check if OTP is expired
      if (new Date() > user.recoveryOTPExpiry) {
        await storage.incrementRecoveryAttempts(user.id);
        await storage.clearRecoveryOTP(user.id);
        return res.status(400).json({ message: "OTP has expired" });
      }

      // Check if OTP matches
      if (user.recoveryOTP !== otp) {
        await storage.incrementRecoveryAttempts(user.id);
        return res.status(400).json({ message: "Invalid OTP" });
      }

      // Update password
      const hashedPassword = await hashPassword(newPassword);
      await storage.updateUser(user.id, { 
        password: hashedPassword,
        recoveryOTP: null,
        recoveryOTPExpiry: null,
        recoveryAttempts: 0
      });

      res.status(200).json({ message: "Password reset successful" });
    } catch (error) {
      console.error("Recovery verify error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
}