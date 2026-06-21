import pptxgen from "pptxgenjs";
import type { DeckSpec, SlideSpec } from "@/types/deck";
import { getTheme, isDarkTheme } from "./theme";
import {
  SLIDE,
  FONT_SIZES,
  titleLayout,
  subtitleLayout,
  contentTitleLayout,
  contentBodyLayout,
  accentBarLayout,
  slideNumLayout,
  leftColumnLayout,
  rightColumnLayout,
  statsCardLayout,
} from "./layouts";

// PptxGenJS ShapeType enum을 문자열 상수로 직접 정의
// (서버 사이드에서 pptxgen.ShapeType이 undefined로 평가되는 문제 방지)
const SHAPE = {
  rect: "rect" as const,
  roundRect: "roundRect" as const,
  line: "line" as const,
};

export async function renderPptx(deck: DeckSpec): Promise<ArrayBuffer> {
  const pptx = new pptxgen();
  const theme = getTheme(deck.designStyle, deck.referenceStyle);

  pptx.layout = "LAYOUT_WIDE";
  pptx.title = deck.title;
  pptx.subject = deck.purpose;

  for (const slide of deck.slides) {
    const pSlide = pptx.addSlide();
    pSlide.background = { color: theme.colors.background };
    addSlideContent(pSlide, slide, theme, deck);
  }

  const buffer = await pptx.write({ outputType: "arraybuffer" });
  return buffer as ArrayBuffer;
}

function addSlideContent(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  deck: DeckSpec
) {
  const isDark = isDarkTheme(deck.designStyle, deck.referenceStyle);
  const textColor = isDark ? theme.colors.textLight : theme.colors.text;
  const mutedColor = theme.colors.textMuted;

  switch (slide.slideType) {
    case "title":
      renderTitleSlide(pSlide, slide, theme, textColor);
      break;
    case "closing":
      renderClosingSlide(pSlide, slide, theme);
      break;
    case "stats":
      renderStatsSlide(pSlide, slide, theme, isDark, textColor, mutedColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
      break;
    case "comparison":
    case "two-column":
      renderTwoColumnSlide(pSlide, slide, theme, isDark, textColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
      break;
    case "quote":
      renderQuoteSlide(pSlide, slide, theme, isDark, textColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
      break;
    case "section":
      renderSectionSlide(pSlide, slide, theme, isDark, textColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
      break;
    case "timeline":
      renderTimelineSlide(pSlide, slide, theme, isDark, textColor, mutedColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
      break;
    default:
      renderContentSlide(pSlide, slide, theme, isDark, textColor);
      addSlideNumber(pSlide, slide.slideNumber, theme);
  }

  if (slide.speakerNote) {
    pSlide.addNotes(slide.speakerNote);
  }
}

function renderTitleSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  _textColor: string
) {
  pSlide.background = { color: theme.colors.primary };

  pSlide.addShape(SHAPE.rect, {
    x: 0,
    y: SLIDE.H - 0.08,
    w: SLIDE.W,
    h: 0.08,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });

  pSlide.addShape(SHAPE.rect, {
    x: 0.5,
    y: SLIDE.H * 0.12,
    w: 0.06,
    h: SLIDE.H * 0.76,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });

  const titleL = titleLayout();
  pSlide.addText(slide.title, {
    x: titleL.x + 0.2,
    y: titleL.y,
    w: titleL.w - 0.2,
    h: titleL.h,
    fontSize: FONT_SIZES.slideTitle,
    color: "FFFFFF",
    bold: true,
    align: "left",
    fontFace: "Arial",
    wrap: true,
  });

  if (slide.subtitle || slide.keyMessage) {
    const subL = subtitleLayout();
    pSlide.addText(slide.subtitle ?? slide.keyMessage, {
      x: subL.x + 0.2,
      y: subL.y,
      w: subL.w - 0.2,
      h: subL.h,
      fontSize: FONT_SIZES.body,
      color: "AAAACC",
      align: "left",
      fontFace: "Arial",
      wrap: true,
    });
  }
}

function renderClosingSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>
) {
  pSlide.background = { color: theme.colors.primary };

  pSlide.addShape(SHAPE.rect, {
    x: 0, y: 0, w: SLIDE.W, h: 0.06,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });
  pSlide.addShape(SHAPE.rect, {
    x: 0, y: SLIDE.H - 0.06, w: SLIDE.W, h: 0.06,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });

  pSlide.addText(slide.title, {
    x: 0, y: SLIDE.H * 0.3,
    w: SLIDE.W, h: 1.0,
    fontSize: FONT_SIZES.slideTitle,
    color: "FFFFFF",
    bold: true,
    align: "center",
    fontFace: "Arial",
    wrap: true,
  });

  if (slide.subtitle) {
    pSlide.addText(slide.subtitle, {
      x: 1.0, y: SLIDE.H * 0.58,
      w: SLIDE.W - 2.0, h: 0.6,
      fontSize: FONT_SIZES.body,
      color: "AAAACC",
      align: "center",
      fontFace: "Arial",
      wrap: true,
    });
  }

  if (slide.keyMessage && slide.keyMessage !== slide.subtitle) {
    pSlide.addText(slide.keyMessage, {
      x: 1.5, y: SLIDE.H * 0.72,
      w: SLIDE.W - 3.0, h: 0.4,
      fontSize: FONT_SIZES.caption,
      color: "8888AA",
      align: "center",
      fontFace: "Arial",
      italic: true,
    });
  }
}

function renderContentSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string
) {
  addHeaderBar(pSlide, theme, isDark);
  addAccentBar(pSlide, theme);

  const titleL = contentTitleLayout();
  pSlide.addText(slide.title, {
    x: titleL.x + 0.15,
    y: titleL.y,
    w: titleL.w,
    h: titleL.h,
    fontSize: FONT_SIZES.heading,
    color: "FFFFFF",
    bold: true,
    align: "left",
    fontFace: "Arial",
    wrap: true,
  });

  const bodyStart = 1.15;
  const bodyL = contentBodyLayout(bodyStart);

  if (slide.keyMessage) {
    pSlide.addText(slide.keyMessage, {
      x: bodyL.x,
      y: bodyStart,
      w: bodyL.w,
      h: 0.4,
      fontSize: FONT_SIZES.body - 1,
      color: isDark ? "9999BB" : "555577",
      align: "left",
      fontFace: "Arial",
      italic: true,
    });
  }

  let contentTop = bodyStart + (slide.keyMessage ? 0.5 : 0.05);

  if (slide.visualType === "divider") {
    pSlide.addShape(SHAPE.line, {
      x: bodyL.x,
      y: contentTop,
      w: bodyL.w,
      h: 0,
      line: { color: theme.colors.accent, width: 2 },
    });
    contentTop += 0.25;
  }

  if (slide.visualType === "card-grid" && slide.bullets && slide.bullets.length > 0) {
    renderCardGrid(pSlide, slide.bullets, theme, isDark, textColor, bodyL.x, contentTop, bodyL.w);
    return;
  }

  if (slide.visualType === "timeline" && slide.bullets && slide.bullets.length > 0) {
    renderTimelineBody(pSlide, slide.bullets, theme, isDark, textColor, bodyL.x, contentTop, bodyL.w);
    return;
  }

  if (slide.bullets && slide.bullets.length > 0 && slide.visualType !== "numbered-list") {
    const bulletY = contentTop;
    const bulletH = SLIDE.H - bulletY - 0.35;
    const bulletLines = slide.bullets.slice(0, 4).map((b) => ({
      text: b,
      options: { bullet: { type: "bullet" } as const, breakLine: true },
    }));

    pSlide.addText(bulletLines, {
      x: bodyL.x + 0.1,
      y: bulletY,
      w: bodyL.w - 0.1,
      h: bulletH,
      fontSize: FONT_SIZES.body,
      color: textColor,
      align: "left",
      fontFace: "Arial",
      paraSpaceAfter: 6,
    });
  }

  if (slide.visualType === "numbered-list" && slide.bullets) {
    const numY = contentTop;
    const numH = SLIDE.H - numY - 0.35;
    const numLines = slide.bullets.slice(0, 4).map((b, i) => ({
      text: `${i + 1}.  ${b}`,
      options: { breakLine: true },
    }));
    pSlide.addText(numLines, {
      x: bodyL.x + 0.1,
      y: numY,
      w: bodyL.w - 0.1,
      h: numH,
      fontSize: FONT_SIZES.body,
      color: textColor,
      align: "left",
      fontFace: "Arial",
      paraSpaceAfter: 6,
    });
  }
}

function renderStatsSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string,
  mutedColor: string
) {
  addHeaderBar(pSlide, theme, isDark);
  addAccentBar(pSlide, theme);

  const titleL = contentTitleLayout();
  pSlide.addText(slide.title, {
    x: titleL.x + 0.15,
    y: titleL.y,
    w: titleL.w,
    h: titleL.h,
    fontSize: FONT_SIZES.heading,
    color: "FFFFFF",
    bold: true,
    align: "left",
    fontFace: "Arial",
  });

  const stats = slide.stats ?? [];
  const count = Math.min(stats.length, 4);

  stats.slice(0, count).forEach((stat, i) => {
    const cardL = statsCardLayout(i, count);
    const cardBg = isDark ? theme.colors.surface : "F0F4FF";

    pSlide.addShape(SHAPE.roundRect, {
      x: cardL.x, y: cardL.y, w: cardL.w, h: cardL.h,
      fill: { color: cardBg },
      line: { color: theme.colors.accent, width: 1 },
      rectRadius: 0.08,
    });

    pSlide.addText(stat.value, {
      x: cardL.x, y: cardL.y + 0.3,
      w: cardL.w, h: 0.9,
      fontSize: 32,
      color: theme.colors.accent,
      bold: true,
      align: "center",
      fontFace: "Arial",
    });

    pSlide.addText(stat.label, {
      x: cardL.x, y: cardL.y + 1.2,
      w: cardL.w, h: 0.4,
      fontSize: FONT_SIZES.body - 1,
      color: textColor,
      bold: true,
      align: "center",
      fontFace: "Arial",
    });

    if (stat.description) {
      pSlide.addText(stat.description, {
        x: cardL.x, y: cardL.y + 1.65,
        w: cardL.w, h: 0.4,
        fontSize: FONT_SIZES.caption,
        color: mutedColor,
        align: "center",
        fontFace: "Arial",
      });
    }
  });
}

function renderTwoColumnSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string
) {
  addHeaderBar(pSlide, theme, isDark);
  addAccentBar(pSlide, theme);

  const titleL = contentTitleLayout();
  pSlide.addText(slide.title, {
    x: titleL.x + 0.15,
    y: titleL.y,
    w: titleL.w,
    h: titleL.h,
    fontSize: FONT_SIZES.heading,
    color: "FFFFFF",
    bold: true,
    align: "left",
    fontFace: "Arial",
  });

  if (slide.tableData) {
    const { headers, rows } = slide.tableData;
    const tableY = 1.2;
    const colW = SLIDE.SAFE_W / headers.length;

    headers.forEach((header, i) => {
      pSlide.addShape(SHAPE.rect, {
        x: SLIDE.MARGIN_X + i * colW,
        y: tableY,
        w: colW - 0.05,
        h: 0.45,
        fill: { color: theme.colors.accent },
        line: { width: 0 },
      });
      pSlide.addText(header, {
        x: SLIDE.MARGIN_X + i * colW + 0.1,
        y: tableY + 0.05,
        w: colW - 0.2,
        h: 0.35,
        fontSize: FONT_SIZES.body,
        color: "FFFFFF",
        bold: true,
        align: "center",
        fontFace: "Arial",
      });
    });

    rows.forEach((row, rowIdx) => {
      const rowY = tableY + 0.5 + rowIdx * 0.5;
      const rowBg =
        rowIdx % 2 === 0
          ? isDark ? "1A2030" : "F8F9FF"
          : isDark ? theme.colors.background : "FFFFFF";
      row.forEach((cell, colIdx) => {
        pSlide.addShape(SHAPE.rect, {
          x: SLIDE.MARGIN_X + colIdx * colW,
          y: rowY,
          w: colW - 0.05,
          h: 0.45,
          fill: { color: rowBg },
          line: { color: theme.colors.border, width: 0.5 },
        });
        pSlide.addText(cell, {
          x: SLIDE.MARGIN_X + colIdx * colW + 0.1,
          y: rowY + 0.05,
          w: colW - 0.2,
          h: 0.35,
          fontSize: FONT_SIZES.body - 2,
          color: textColor,
          align: "center",
          fontFace: "Arial",
        });
      });
    });
  } else {
    const leftL = leftColumnLayout();
    const rightL = rightColumnLayout();
    const bullets = slide.bullets ?? [];
    const half = Math.ceil(bullets.length / 2);

    const leftBullets = bullets.slice(0, half).map((b) => ({
      text: b,
      options: { bullet: { type: "bullet" } as const, breakLine: true },
    }));
    const rightBullets = bullets.slice(half).map((b) => ({
      text: b,
      options: { bullet: { type: "bullet" } as const, breakLine: true },
    }));

    if (leftBullets.length > 0) {
      pSlide.addText(leftBullets, {
        x: leftL.x, y: leftL.y, w: leftL.w, h: leftL.h,
        fontSize: FONT_SIZES.body,
        color: textColor,
        fontFace: "Arial",
        paraSpaceAfter: 6,
      });
    }

    if (rightBullets.length > 0) {
      pSlide.addText(rightBullets, {
        x: rightL.x, y: rightL.y, w: rightL.w, h: rightL.h,
        fontSize: FONT_SIZES.body,
        color: textColor,
        fontFace: "Arial",
        paraSpaceAfter: 6,
      });
    }
  }
}

function renderSectionSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string
) {
  pSlide.background = { color: isDark ? theme.colors.surface : theme.colors.background };

  pSlide.addShape(SHAPE.rect, {
    x: 0,
    y: SLIDE.H * 0.42,
    w: SLIDE.W,
    h: 0.06,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });

  pSlide.addText(slide.title, {
    x: SLIDE.MARGIN_X,
    y: SLIDE.H * 0.22,
    w: SLIDE.SAFE_W,
    h: 1.0,
    fontSize: FONT_SIZES.slideTitle,
    color: textColor,
    bold: true,
    align: "center",
    fontFace: "Arial",
    wrap: true,
  });

  if (slide.subtitle || slide.keyMessage) {
    pSlide.addText(slide.subtitle ?? slide.keyMessage, {
      x: SLIDE.MARGIN_X,
      y: SLIDE.H * 0.52,
      w: SLIDE.SAFE_W,
      h: 0.6,
      fontSize: FONT_SIZES.body,
      color: theme.colors.textMuted,
      align: "center",
      fontFace: "Arial",
      wrap: true,
    });
  }
}

function renderTimelineSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string,
  mutedColor: string
) {
  addHeaderBar(pSlide, theme, isDark);
  addAccentBar(pSlide, theme);

  const titleL = contentTitleLayout();
  pSlide.addText(slide.title, {
    x: titleL.x + 0.15,
    y: titleL.y,
    w: titleL.w,
    h: titleL.h,
    fontSize: FONT_SIZES.heading,
    color: "FFFFFF",
    bold: true,
    align: "left",
    fontFace: "Arial",
    wrap: true,
  });

  const bodyStart = 1.15;
  const bodyL = contentBodyLayout(bodyStart);

  if (slide.keyMessage) {
    pSlide.addText(slide.keyMessage, {
      x: bodyL.x,
      y: bodyStart,
      w: bodyL.w,
      h: 0.35,
      fontSize: FONT_SIZES.body - 1,
      color: mutedColor,
      align: "left",
      fontFace: "Arial",
      italic: true,
    });
  }

  const timelineTop = bodyStart + (slide.keyMessage ? 0.45 : 0.05);
  if (slide.bullets && slide.bullets.length > 0) {
    renderTimelineBody(pSlide, slide.bullets, theme, isDark, textColor, bodyL.x, timelineTop, bodyL.w);
  }
}

function renderTimelineBody(
  pSlide: pptxgen.Slide,
  bullets: string[],
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string,
  x: number,
  y: number,
  w: number
) {
  const items = bullets.slice(0, 4);
  const count = items.length;
  const stepW = w / count;
  const lineY = y + 0.35;

  if (count > 1) {
    pSlide.addShape(SHAPE.line, {
      x: x + stepW * 0.5,
      y: lineY,
      w: w - stepW,
      h: 0,
      line: { color: theme.colors.border, width: 1.5 },
    });
  }

  items.forEach((label, i) => {
    const centerX = x + stepW * i + stepW * 0.5;

    pSlide.addShape(SHAPE.roundRect, {
      x: centerX - 0.18,
      y: y,
      w: 0.36,
      h: 0.36,
      fill: { color: theme.colors.accent },
      line: { width: 0 },
      rectRadius: 0.18,
    });

    pSlide.addText(String(i + 1), {
      x: centerX - 0.18,
      y: y + 0.04,
      w: 0.36,
      h: 0.28,
      fontSize: FONT_SIZES.caption,
      color: "FFFFFF",
      bold: true,
      align: "center",
      fontFace: "Arial",
    });

    pSlide.addText(label, {
      x: centerX - stepW * 0.42,
      y: y + 0.55,
      w: stepW * 0.84,
      h: 1.5,
      fontSize: FONT_SIZES.caption,
      color: textColor,
      align: "center",
      fontFace: "Arial",
      wrap: true,
    });
  });
}

function renderCardGrid(
  pSlide: pptxgen.Slide,
  bullets: string[],
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string,
  x: number,
  y: number,
  w: number
) {
  const items = bullets.slice(0, 4);
  const cols = items.length <= 2 ? items.length : 2;
  const rows = Math.ceil(items.length / cols);
  const gap = 0.15;
  const cardW = (w - gap * (cols - 1)) / cols;
  const cardH = rows === 1 ? 2.2 : 1.5;
  const cardBg = isDark ? theme.colors.surface : "F0F4FF";

  items.forEach((text, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cardX = x + col * (cardW + gap);
    const cardY = y + row * (cardH + gap);

    pSlide.addShape(SHAPE.roundRect, {
      x: cardX,
      y: cardY,
      w: cardW,
      h: cardH,
      fill: { color: cardBg },
      line: { color: theme.colors.accent, width: 1 },
      rectRadius: 0.08,
    });

    pSlide.addShape(SHAPE.rect, {
      x: cardX,
      y: cardY,
      w: cardW,
      h: 0.08,
      fill: { color: theme.colors.accent },
      line: { width: 0 },
    });

    pSlide.addText(text, {
      x: cardX + 0.12,
      y: cardY + 0.2,
      w: cardW - 0.24,
      h: cardH - 0.3,
      fontSize: FONT_SIZES.body - 1,
      color: textColor,
      align: "left",
      fontFace: "Arial",
      wrap: true,
      valign: "top",
    });
  });
}

function renderQuoteSlide(
  pSlide: pptxgen.Slide,
  slide: SlideSpec,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean,
  textColor: string
) {
  pSlide.background = { color: isDark ? "0D1117" : "F5F5FF" };

  pSlide.addText("\u201C", {
    x: 0.3, y: 0.1, w: 1.0, h: 1.5,
    fontSize: 80,
    color: theme.colors.accent,
    fontFace: "Arial",
    bold: true,
    transparency: 30,
  });

  pSlide.addText(slide.keyMessage, {
    x: 1.0, y: 1.0, w: SLIDE.W - 2.0, h: 2.5,
    fontSize: FONT_SIZES.subheading,
    color: textColor,
    align: "center",
    fontFace: "Arial",
    italic: true,
    wrap: true,
  });

  pSlide.addShape(SHAPE.line, {
    x: SLIDE.W * 0.35, y: 3.7,
    w: SLIDE.W * 0.3, h: 0,
    line: { color: theme.colors.accent, width: 2 },
  });

  if (slide.subtitle) {
    pSlide.addText(`\u2014 ${slide.subtitle}`, {
      x: 0, y: 3.9, w: SLIDE.W, h: 0.4,
      fontSize: FONT_SIZES.caption,
      color: theme.colors.textMuted,
      align: "center",
      fontFace: "Arial",
    });
  }
}

function addHeaderBar(
  pSlide: pptxgen.Slide,
  theme: ReturnType<typeof getTheme>,
  isDark: boolean
) {
  pSlide.addShape(SHAPE.rect, {
    x: 0, y: 0, w: SLIDE.W, h: 1.0,
    fill: { color: isDark ? theme.colors.surface : theme.colors.primary },
    line: { width: 0 },
  });
}

function addAccentBar(pSlide: pptxgen.Slide, theme: ReturnType<typeof getTheme>) {
  const barL = accentBarLayout();
  pSlide.addShape(SHAPE.rect, {
    x: barL.x, y: barL.y, w: barL.w, h: barL.h,
    fill: { color: theme.colors.accent },
    line: { width: 0 },
  });
}

function addSlideNumber(
  pSlide: pptxgen.Slide,
  num: number,
  theme: ReturnType<typeof getTheme>
) {
  const numL = slideNumLayout();
  pSlide.addText(String(num), {
    x: numL.x, y: numL.y, w: numL.w, h: numL.h,
    fontSize: FONT_SIZES.slideNum,
    color: theme.colors.slideNumColor,
    align: "right",
    fontFace: "Arial",
  });
}
