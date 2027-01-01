import type { NextConfig } from "next";

import {
  SECURITY_HEADERS,
  SERVICE_WORKER_HEADERS,
} from "./src/constants/app/app.constants";

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/sw.js", headers: SERVICE_WORKER_HEADERS },
    ];
  },
};

export default nextConfig;
