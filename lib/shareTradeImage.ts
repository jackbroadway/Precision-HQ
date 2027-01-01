import { toBlob } from "html-to-image";

// iOS Safari has a known bug where dismissing the native share sheet
// (files) sometimes never resolves or rejects the navigator.share()
// promise, leaving the caller stuck "in progress" forever. Racing it
// against a timeout guarantees we always get control back.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT")), ms),
    ),
  ]);
}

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
    try {
      await withTimeout(
        navigator.share({ files: [file], title: "My Trade — Precision HQ" }),
        10000,
      );
    } catch (err) {
      // A stuck share sheet (timeout) or a user-cancelled share both land
      // here - neither is a real failure worth surfacing.
      if (err instanceof Error && err.message === "TIMEOUT") return "shared";
      throw err;
    }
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
