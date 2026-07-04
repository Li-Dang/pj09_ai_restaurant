import * as FileSystem from "expo-file-system/legacy";
import { EnhancedImage, GeneratedCopy, VideoTask } from "../types";
import { VIDEO_CONFIG } from "../constants";

const OUTPUT_DIR = FileSystem.cacheDirectory + "videos/";

export function buildVideoCommand(
  images: EnhancedImage[],
  copy: GeneratedCopy,
  outputPath: string
): string {
  const inputs = images.map((img) => `-i "${img.enhancedUri}"`).join(" ");
  const filterComplex = buildFilterComplex(images, copy);
  const bgmPath = (FileSystem.bundleDirectory || "") + "assets/bgm/bgm_food_light.mp3";

  return [
    inputs,
    `-i "${bgmPath}"`,
    `-filter_complex "${filterComplex}"`,
    `-t ${images.length * VIDEO_CONFIG.imageDuration}`,
    `-c:v libx264`,
    `-preset ultrafast`,
    `-crf 23`,
    `-pix_fmt yuv420p`,
    `-c:a aac`,
    `-b:a 128k`,
    `-shortest`,
    `-y "${outputPath}"`,
  ].join(" ");
}

function buildFilterComplex(images: EnhancedImage[], copy: GeneratedCopy): string {
  const { imageDuration, transitionDuration, outputWidth, outputHeight } = VIDEO_CONFIG;
  const totalDuration = images.length * imageDuration;
  const filters: string[] = [];

  images.forEach((_, i) => {
    filters.push(
      `[${i}:v]scale=${outputWidth}:${outputHeight}:force_original_aspect_ratio=decrease,pad=${outputWidth}:${outputHeight}:(ow-iw)/2:(oh-ih)/2,setsar=1[v${i}]`
    );
  });

  let prevOutput = "[v0]";
  if (images.length > 1) {
    for (let i = 1; i < images.length; i++) {
      const offset = i * imageDuration - transitionDuration;
      const name = `x${i}`;
      filters.push(`[v${i}]fade=t=in:st=0:d=${transitionDuration},setpts=PTS-STARTPTS+${offset}/TB[fade${i}]`);
      filters.push(`${prevOutput}[fade${i}]overlay,fade=t=out:st=${totalDuration - transitionDuration}:d=${transitionDuration}[${name}]`);
      prevOutput = `[${name}]`;
    }
  }

  const subtitleLines = formatSubtitleForDrawtext(copy.douyinScript);
  const subtitleFilter = buildDrawtextFilter(subtitleLines, outputWidth, outputHeight);
  filters.push(`${prevOutput}${subtitleFilter}[outv]`);
  return filters.join(";");
}

function formatSubtitleForDrawtext(text: string): string[] {
  const lines: string[] = [];
  const maxCharsPerLine = 20;
  const maxLines = 4;
  let remaining = text.replace(/\n/g, " ");
  while (remaining.length > 0 && lines.length < maxLines) {
    if (remaining.length <= maxCharsPerLine) {
      lines.push(remaining);
      break;
    }
    const searchRange = remaining.slice(0, maxCharsPerLine);
    const lastComma = searchRange.lastIndexOf("，");
    const lastPeriod = searchRange.lastIndexOf("。");
    const lastSpace = searchRange.lastIndexOf(" ");
    const cutPoint = Math.max(lastComma, lastPeriod, lastSpace, 0) || maxCharsPerLine;
    lines.push(remaining.slice(0, cutPoint + 1));
    remaining = remaining.slice(cutPoint + 1);
  }
  return lines;
}

function buildDrawtextFilter(lines: string[], width: number, height: number): string {
  const lineHeight = 48;
  const startY = height * 0.75;
  const drawtexts = lines.map((line, i) => {
    const y = startY + i * lineHeight;
    const escapedLine = line.replace(/'/g, "\'").replace(/:/g, "\:").replace(/,/g, "\,");
    return `drawtext=text='${escapedLine}':fontsize=32:fontcolor=white:borderw=2:bordercolor=black@0.5:x=(w-text_w)/2:y=${y}:enable='between(t,0,999)'`;
  });
  return `,${drawtexts.join(",")}`;
}

export async function synthesizeVideoSimulated(task: VideoTask): Promise<string> {
  await FileSystem.makeDirectoryAsync(OUTPUT_DIR, { intermediates: true });
  const outputPath = OUTPUT_DIR + "output_" + Date.now() + ".mp4";
  for (let i = 0; i <= 100; i += 10) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    task.progress = i;
  }
  return outputPath;
}

export async function cleanupCache(): Promise<void> {
  try {
    await FileSystem.deleteAsync(OUTPUT_DIR, { idempotent: true });
  } catch {
    // ignore
  }
}
