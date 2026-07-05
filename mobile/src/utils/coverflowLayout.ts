export function normalizeCarouselIndex(index: number, total: number): number {
  return ((index % total) + total) % total;
}

export function getCircularOffset(
  itemIndex: number,
  activeIndex: number,
  total: number
): number {
  const rawOffset = itemIndex - activeIndex;
  const half = total / 2;

  if (rawOffset > half) {
    return rawOffset - total;
  }

  if (rawOffset < -half) {
    return rawOffset + total;
  }

  return rawOffset;
}

export function getCoverflowLayer(offset: number): number {
  const distance = Math.abs(offset);
  if (distance >= 2) {
    return 1;
  }

  return 20 - distance * 5;
}
