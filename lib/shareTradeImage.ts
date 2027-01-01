import { toBlob } from "html-to-image";

export async function captureAndShare(
  node: HTMLElement,
  filename: string,
): Promise<"shared" | "downloaded"> {
  const blob = await toBlob(node, { pixelRatio: 1, cacheBust: true });
  if (!blob) throw new Error("Couldn't generate the image.");

  const file = new File([blob], filename, { type: "image/png" });

  if (
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({ files: [file], title: "My Trade — Precision HQ" });
    return "shared";
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return "downloaded";
}
