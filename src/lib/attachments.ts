import { newId } from "./id";

export type Attachment =
  | { id: string; name: string; kind: "text"; text: string }
  /** `url` is a data URL, so the image stays in this browser until it is sent. */
  | { id: string; name: string; kind: "image"; url: string };

export const MAX_FILES = 8;
const MAX_TEXT_BYTES = 256 * 1024;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
/** Larger images are scaled down. Models do the same, so more pixels only cost time and storage. */
const MAX_IMAGE_SIDE = 1568;

/** SVG is left out because models do not read it as an image. It can be attached as text. */
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const IMAGE_URL = /^data:image\/(png|jpeg|webp|gif);base64,[a-z\d+/=]+$/i;

/** A reason the user can understand for refusing a file. */
export class AttachmentError extends Error {
  override name = "AttachmentError";
}

const isImage = (file: File) => IMAGE_TYPES.includes(file.type);

async function readText(file: File): Promise<string> {
  if (file.size > MAX_TEXT_BYTES) {
    throw new AttachmentError(`“${file.name}” is too large. Text files can be up to 256 KB.`);
  }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (text.includes("\0")) throw new TypeError("Binary data");
    return text;
  } catch {
    throw new AttachmentError(
      `“${file.name}” is not a text file. PDFs and documents do not work yet.`,
    );
  }
}

async function readImage(file: File): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new AttachmentError(`“${file.name}” is too large. Images can be up to 20 MB.`);
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AttachmentError(`“${file.name}” could not be read as an image.`);
  }
  // Drawing the image again also removes hidden details such as the location it was taken at.
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return file.type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL();
}

export async function readAttachment(file: File, allowImages: boolean): Promise<Attachment> {
  const base = { id: newId(), name: file.name || "Pasted file" };
  if (!isImage(file)) return { ...base, kind: "text", text: await readText(file) };
  if (!allowImages) {
    throw new AttachmentError("This model does not accept images. Choose one that does.");
  }
  return { ...base, kind: "image", url: await readImage(file) };
}

/** Puts a file in the message as a code block whose fence cannot be closed by the file itself. */
export function quoteFile(name: string, text: string): string {
  const longest = Math.max(2, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length));
  const fence = "`".repeat(longest + 1);
  return `File: ${name}\n${fence}\n${text}\n${fence}`;
}
