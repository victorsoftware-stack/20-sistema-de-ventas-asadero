import crypto from "node:crypto";
import "@testing-library/jest-dom/vitest";

if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
  process.env.AUTH_SECRET = crypto.randomBytes(32).toString("hex");
}

process.env.NEXT_PUBLIC_APP_NAME = "Biti Asadero";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "34600123456";
process.env.NEXT_PUBLIC_CURRENCY = "EUR";
process.env.NEXT_PUBLIC_LOCALE = "es-ES";
