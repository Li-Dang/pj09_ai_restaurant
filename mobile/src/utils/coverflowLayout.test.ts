import {
  getCircularOffset,
  getCoverflowLayer,
  normalizeCarouselIndex,
} from "./coverflowLayout";

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

assertEqual(normalizeCarouselIndex(4, 4), 0, "wraps forward");
assertEqual(normalizeCarouselIndex(-1, 4), 3, "wraps backward");
assertEqual(getCircularOffset(3, 0, 4), -1, "previous item sits left");
assertEqual(getCircularOffset(1, 0, 4), 1, "next item sits right");
assertEqual(getCircularOffset(0, 0, 4), 0, "active item is centered");
assertEqual(getCoverflowLayer(0), 20, "center layer is highest");
assertEqual(getCoverflowLayer(1), 15, "near side card sits below center");
assertEqual(getCoverflowLayer(2), 1, "far card stays behind");
