import type { NextConfig } from "next";

import {
  SECURITY_HEADERS,
  SERVICE_WORKER_HEADERS,
} from "./src/constants/app/app.constants";

const appUrl = process.env.BETTER_AUTH_URL
  ? new URL(process.env.BETTER_AUTH_URL)
  : null;

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  experimental: {
    staleTimes: { dynamic: 60, static: 180 },
  },
  async redirects() {
    const moved = ["connections", "data"].map((page) => ({
      source: `/${page}`,
      destination: `/settings/${page}`,
      permanent: true,
    }));

    return appUrl?.protocol === "https:"
      ? [
          ...moved,
          {
            source: "/:path*",
            has: [
              { type: "header", key: "x-forwarded-proto", value: "http" },
              { type: "host", value: appUrl.hostname },
            ],
            destination: `${appUrl.origin}/:path*`,
            permanent: true,
          },
          ...(appUrl.hostname.endsWith(".herokuapp.com")
            ? []
            : [
                {
                  source: "/:path*",
                  has: [
                    { type: "host" as const, value: ".+\\.herokuapp\\.com" },
                  ],
                  destination: `${appUrl.origin}/:path*`,
                  permanent: false,
                },
              ]),
        ]
      : moved;
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/sw.js", headers: SERVICE_WORKER_HEADERS },
    ];
  },
};

export default nextConfig;
