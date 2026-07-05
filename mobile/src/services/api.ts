import { GenerateRequest, GenerateResponse, LocalVideoResponse } from "../types";
import { API_BASE_URL, TIMEOUT } from "../constants";
import * as FileSystem from "expo-file-system/legacy";

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  setBaseUrl(url: string) {
    this.baseUrl = url;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT.apiRequest);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async generateContent(data: GenerateRequest): Promise<GenerateResponse> {
    return this.request<GenerateResponse>("/api/generate", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async uploadImages(images: { uri: string; fileName: string }[]): Promise<string[]> {
    const urls: string[] = [];

    for (const img of images) {
      const response = await FileSystem.uploadAsync(
        `${this.baseUrl}/api/upload`,
        img.uri,
        {
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: "files",
          mimeType: getImageMimeType(img.fileName),
          httpMethod: "POST",
        }
      );

      let data: { urls?: string[]; detail?: string };
      try {
        data = JSON.parse(response.body);
      } catch {
        throw new Error(`Upload Error: ${response.status} ${response.body}`);
      }

      if (response.status < 200 || response.status >= 300 || !data.urls?.length) {
        throw new Error(
          `Upload Error: ${response.status} ${data.detail || response.body}`
        );
      }

      urls.push(...data.urls);
    }

    return urls;
  }

  async generateLocalVideo(imageUris: string[]): Promise<LocalVideoResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT.videoSynthesis);

    let data: LocalVideoResponse;
    try {
      const response = await fetch(`${this.baseUrl}/api/local-video`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUris }),
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Video Error: ${response.status} ${detail}`);
      }

      data = await response.json();
    } finally {
      clearTimeout(timeoutId);
    }

    return {
      ...data,
      videoUrl: data.videoUrl.startsWith("http")
        ? data.videoUrl
        : `${this.baseUrl}${data.videoUrl}`,
    };
  }

  async healthCheck(): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/health`, { method: "GET" });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const apiService = new ApiService();

function getImageMimeType(fileName: string): string {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".png")) {
    return "image/png";
  }
  if (lowerName.endsWith(".webp")) {
    return "image/webp";
  }
  if (lowerName.endsWith(".heic") || lowerName.endsWith(".heif")) {
    return "image/heic";
  }
  return "image/jpeg";
}
