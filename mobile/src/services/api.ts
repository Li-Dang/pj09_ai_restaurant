import { GenerateRequest, GenerateResponse } from "../types";
import { API_BASE_URL, TIMEOUT } from "../constants";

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
    const formData = new FormData();
    for (const img of images) {
      const response = await fetch(img.uri);
      const blob = await response.blob();
      formData.append("files", blob, img.fileName);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT.apiRequest);

    try {
      const res = await fetch(`${this.baseUrl}/api/upload`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      const data = await res.json();
      return data.urls;
    } finally {
      clearTimeout(timeoutId);
    }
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
