import type { BriefInput, ReferenceStyleProfile } from "@/types/deck";
import { parseReferencePptx } from "./parseReferencePptx";
import { capturePageReference } from "./capturePageReference";
import { parseReferenceMedia } from "./parseReferenceMedia";

const MAX_REFERENCE_SIZE = 15 * 1024 * 1024;

function isPptxUrl(url: string): boolean {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    return pathname.endsWith(".pptx");
  } catch {
    return url.toLowerCase().endsWith(".pptx");
  }
}

function isWebUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

async function fetchPptxFromUrl(url: string): Promise<ArrayBuffer> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept:
          "application/vnd.openxmlformats-officedocument.presentationml.presentation,*/*",
      },
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new Error("참조 PPT URL에 접근할 수 없습니다.");
  }

  if (!response.ok) {
    throw new Error(`참조 PPT 다운로드 실패 (${response.status}).`);
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_REFERENCE_SIZE) {
    throw new Error("참조 PPT 파일이 너무 큽니다 (최대 15MB).");
  }

  const header = new Uint8Array(buffer.slice(0, 4));
  if (header[0] !== 0x50 || header[1] !== 0x4b) {
    throw new Error("다운로드한 파일이 PPTX 형식이 아닙니다.");
  }

  return buffer;
}

function decodeBase64Pptx(base64: string): ArrayBuffer {
  const cleaned = base64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(cleaned, "base64");
  if (buffer.byteLength > MAX_REFERENCE_SIZE) {
    throw new Error("참조 PPT 파일이 너무 큽니다 (최대 15MB).");
  }
  if (buffer.byteLength < 100) {
    throw new Error("업로드된 PPT 파일이 올바르지 않습니다.");
  }
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
}

export async function resolveReferenceStyle(
  brief: BriefInput
): Promise<ReferenceStyleProfile | null> {
  if (!brief.useReferenceStyle) return null;

  if (brief.referenceStyle) {
    return brief.referenceStyle;
  }

  if (brief.referenceMediaFiles?.length) {
    return parseReferenceMedia(brief.referenceMediaFiles);
  }

  if (brief.referencePptBase64) {
    return parseReferencePptx(decodeBase64Pptx(brief.referencePptBase64));
  }

  const url = brief.referencePptUrl?.trim();
  if (!url) {
    throw new Error("참조 스타일 매칭을 사용하려면 URL 또는 파일을 제공해주세요.");
  }

  if (!isWebUrl(url)) {
    throw new Error("올바른 http(s) URL을 입력해주세요.");
  }

  if (isPptxUrl(url)) {
    return parseReferencePptx(await fetchPptxFromUrl(url));
  }

  return capturePageReference(url, brief.apiKey);
}
