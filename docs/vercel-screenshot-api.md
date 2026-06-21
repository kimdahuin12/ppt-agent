# Vercel Screenshot API Deployment

PPT Agent can capture a web URL as a style reference with Playwright. In
serverless environments such as Vercel, bundling and launching a Chromium
browser can be unreliable or slow. For production Vercel deployments, configure
an external Screenshot API and let the app use it before falling back to local
Playwright and HTML metadata extraction.

## Environment variable

Set the endpoint in Vercel:

```bash
vercel env add SCREENSHOT_API_URL
```

Example value:

```env
SCREENSHOT_API_URL=https://your-screenshot-service.example.com/capture
```

## Request contract

`src/lib/ppt/capturePageReference.ts` sends a `POST` request:

```json
{
  "url": "https://example.com",
  "width": 1280,
  "height": 720,
  "fullPage": false
}
```

Required behavior:

- capture a 1280x720 viewport PNG
- return within 30 seconds
- reject private/internal URLs in the Screenshot API service if it is public
- return either PNG bytes or JSON with one of these fields:
  - `screenshotBase64`
  - `base64`
  - `dataUrl`

## JSON response example

```json
{
  "screenshotBase64": "iVBORw0KGgoAAAANSUhEUgAA..."
}
```

## Binary response example

Return the PNG body directly with:

```http
Content-Type: image/png
```

## Runtime behavior

1. If `SCREENSHOT_API_URL` is set, PPT Agent calls the external Screenshot API.
2. If that fails and local Playwright is available, it tries local Playwright.
3. If screenshot capture still fails, it falls back to HTML metadata extraction.
4. Successful URL style profiles are cached in server memory by URL hash for 24
   hours.

## Minimal Screenshot API sketch

The Screenshot API can be a small Node service running in an environment where
Chromium is available:

```ts
import { chromium } from "playwright";

export async function POST(req: Request) {
  const { url, width = 1280, height = 720, fullPage = false } = await req.json();
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    const screenshot = await page.screenshot({ type: "png", fullPage });

    return new Response(screenshot, {
      headers: { "Content-Type": "image/png" },
    });
  } finally {
    await browser.close();
  }
}
```

