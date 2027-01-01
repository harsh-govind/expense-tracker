import { ATTACHMENT_IMAGE_SIZE } from "@/constants/attachment/attachment.constants";

const QUALITY = 0.85;

export async function prepareAttachment(file: File) {
  if (file.type === "application/pdf") {
    return file;
  }

  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(
    1,
    ATTACHMENT_IMAGE_SIZE / Math.max(image.width, image.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No canvas");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );

  if (!blob) {
    throw new Error("No image");
  }

  return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", {
    type: blob.type,
  });
}
