import OpenAI from "openai";

export async function describeVisualStyle(
  screenshotBase64: string,
  apiKey?: string
): Promise<string | null> {
  const key = apiKey ?? process.env.OPENAI_API_KEY;
  if (!key) return null;

  try {
    const client = new OpenAI({ apiKey: key });
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_VISION_MODEL ?? "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "이 웹페이지/슬라이드 스크린샷의 PPT 디자인 특성을 한국어 2-3문장으로 설명하세요. 색상 톤, 레이아웃 밀도, 타이포 계층, 시각적 분위기(미니멀/기업/테크/크리에이티브)를 포함하세요.",
            },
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
