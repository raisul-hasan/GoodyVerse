import type { NextConfig } from "next";
import { parseEnvironment } from "./src/server/config/env-schema";

parseEnvironment(process.env);

const nextConfig: NextConfig = { poweredByHeader: false, agentRules: false };

export default nextConfig;
