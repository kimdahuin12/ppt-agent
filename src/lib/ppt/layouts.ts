// Slide layout constants for 16:9 (10" x 5.625" = 25.4cm x 14.29cm)
export const SLIDE = {
  W: 10,
  H: 5.625,
  MARGIN_X: 0.5,
  MARGIN_Y: 0.35,
  SAFE_W: 9.0,
  SAFE_H: 4.9,
};

export const FONT_SIZES = {
  slideTitle: 32,
  sectionTitle: 28,
  heading: 24,
  subheading: 18,
  body: 16,
  caption: 12,
  slideNum: 9,
};

export function titleLayout() {
  return {
    x: SLIDE.MARGIN_X,
    y: SLIDE.H * 0.28,
    w: SLIDE.SAFE_W,
    h: 1.4,
  };
}

export function subtitleLayout() {
  return {
    x: SLIDE.MARGIN_X,
    y: SLIDE.H * 0.55,
    w: SLIDE.SAFE_W,
    h: 0.7,
  };
}

export function contentTitleLayout() {
  return {
    x: SLIDE.MARGIN_X,
    y: SLIDE.MARGIN_Y,
    w: SLIDE.SAFE_W,
    h: 0.8,
  };
}

export function contentBodyLayout(topOffset = 1.2) {
  return {
    x: SLIDE.MARGIN_X,
    y: topOffset,
    w: SLIDE.SAFE_W,
    h: SLIDE.H - topOffset - 0.4,
  };
}

export function accentBarLayout() {
  return {
    x: 0,
    y: 0,
    w: 0.08,
    h: SLIDE.H,
  };
}

export function headerBarLayout() {
  return {
    x: 0,
    y: 0,
    w: SLIDE.W,
    h: 1.0,
  };
}

export function footerLayout() {
  return {
    x: SLIDE.MARGIN_X,
    y: SLIDE.H - 0.35,
    w: SLIDE.SAFE_W,
    h: 0.3,
  };
}

export function slideNumLayout() {
  return {
    x: SLIDE.W - 0.8,
    y: SLIDE.H - 0.35,
    w: 0.5,
    h: 0.3,
  };
}

export function leftColumnLayout(topOffset = 1.2) {
  return {
    x: SLIDE.MARGIN_X,
    y: topOffset,
    w: SLIDE.SAFE_W * 0.47,
    h: SLIDE.H - topOffset - 0.4,
  };
}

export function rightColumnLayout(topOffset = 1.2) {
  return {
    x: SLIDE.MARGIN_X + SLIDE.SAFE_W * 0.53,
    y: topOffset,
    w: SLIDE.SAFE_W * 0.47,
    h: SLIDE.H - topOffset - 0.4,
  };
}

export function statsCardLayout(index: number, total: number) {
  const cardW = (SLIDE.SAFE_W - (total - 1) * 0.2) / total;
  return {
    x: SLIDE.MARGIN_X + index * (cardW + 0.2),
    y: 1.4,
    w: cardW,
    h: 2.4,
  };
}
