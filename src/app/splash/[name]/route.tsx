import { ImageResponse } from "next/og";

import { AppIconArt } from "@/components/brand/app-icon-art";
import { APP_COLORS } from "@/constants/app/app.constants";
import { splashImages } from "@/lib/pwa/splash";

export const dynamicParams = false;

export function generateStaticParams() {
  return splashImages.map(({ name }) => ({ name }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/splash/[name]">,
) {
  const { name } = await params;
  const image = splashImages.find((item) => item.name === name);

  if (!image) {
    return new Response(null, { status: 404 });
  }

  const size = Math.round(image.width / 4);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: APP_COLORS[image.theme],
        }}
      >
        <div
          style={{
            width: size,
            height: size,
            display: "flex",
            overflow: "hidden",
            borderRadius: size / 4.5,
          }}
        >
          <AppIconArt size={size} />
        </div>
      </div>
    ),
    { width: image.width, height: image.height },
  );
}
