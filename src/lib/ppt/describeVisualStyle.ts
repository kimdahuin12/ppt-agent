import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import type { LLMProviderName } from "@/types/deck";
import { getVisionModel, resolveVisionApiKey } from "@/lib/llm/resolveProvider";

const VISION_PROMPT =
  "이 웹페이지/슬라이드 스크린샷의 PPT 디자인 특성을 한국어 2-3문장으로 설명하세요. 색상 톤, 레이아웃 밀도, 타이포 계층, 시각적 분위기(미니멀/기업/테크/크리에이티브)를 포함하세요.";

export async function describeVisualStyle(
  screenshotBase64: string,
  options?: {
    apiKey?: string;
    llmProvider?: LLMProviderName;
  }
): Promise<string | null> {
  const providerName = options?.llmProvider ?? "openai";
  const key = resolveVisionApiKey(providerName, options?.apiKey);
  if (!key) return null;

  try {
    if (providerName === "gemini") {
      const genAI = new GoogleGenerativeAI(key);
      const model = genAI.getGenerativeModel({
        model: getVisionModel("gemini"),
      });
      const result = await model.generateContent([
        VISION_PROMPT,
        {
          inlineData: {
            mimeType: "image/png",
            data: screenshotBase64,
          },
        },
      ]);
      return result.response.text()?.trim() ?? null;
    }

    const client = new OpenAI({ apiKey: key });
    const response = await client.chat.completions.create({
      model: getVisionModel("openai"),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: VISION_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:image/png;base64,${screenshotBase64}` },
            },
          ],
        },
      ],
      max_tokens: 300,
    });
    return response.choices[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}
