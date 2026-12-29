import { toSvg } from "html-to-image";

const FETCH_TIMEOUT = 20_000;
const EXPORT_TIMEOUT = 90_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Every browser on iPhone and iPad uses WebKit. iPadOS reports itself as a Mac. */
export function isIOS() {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  );
}

const isWebKit = () =>
  isIOS() || (/AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent));

async function toDataUrl(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT) });
  if (!res.ok) throw new Error(`Cover returned ${res.status}.`);
  const blob = await res.blob();

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Embeds the covers in the poster and returns a function that undoes it.
 *
 * html-to-image can embed them itself, but then waits for a load event on each
 * detached SVG <image>. Safari may never send it, which leaves the export
 * waiting forever. It skips images that already are data URLs.
 */
async function embedCovers(node: HTMLElement) {
  const targets = [...node.querySelectorAll<Element>("img, image")].flatMap((el) => {
    const name = el.tagName.toLowerCase() === "img" ? "src" : "href";
    const url = el.getAttribute(name);
    return url && !url.startsWith("data:") ? [{ el, name, url }] : [];
  });

  const urls = [...new Set(targets.map((t) => t.url))];
  const embedded = new Map(
    await Promise.all(urls.map(async (url) => [url, await toDataUrl(url)] as const))
  );

  for (const { el, name, url } of targets) el.setAttribute(name, embedded.get(url)!);
  return () => {
    for (const { el, name, url } of targets) el.setAttribute(name, url);
  };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The poster image could not be loaded."));
    img.src = src;
  });
}

async function render(node: HTMLElement, width: number, height: number, background: string) {
  await document.fonts.ready;
  const restore = await embedCovers(node);
  let svg: string;

  try {
    svg = await toSvg(node, { width, height });
  } finally {
    restore();
  }

  const img = await loadImage(svg);
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");

  const draw = () => {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  draw();
  if (isWebKit()) {
    // Safari reports the SVG as loaded before its fonts and covers are decoded.
    for (let i = 0; i < 3; i++) {
      await wait(300);
      draw();
    }
  }

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed."))), "image/png")
  );
}

/** The poster as a PNG at twice its CSS size. Rejects instead of waiting forever. */
export async function exportPoster(
  node: HTMLElement,
  options: { width: number; height: number; background: string }
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Poster export timed out.")), EXPORT_TIMEOUT);
  });

  try {
    return await Promise.race([render(node, options.width, options.height, options.background), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.download = file.name;
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** iPhone and iPad save images through the share sheet ("Save Image"). */
export const canShareFile = (file: File) => isIOS() && !!navigator.canShare?.({ files: [file] });
