import { handlers } from "@/auth";

// Mongoose needs the Node runtime; Auth.js would otherwise default to Edge.
export const runtime = "nodejs";

export const { GET, POST } = handlers;
