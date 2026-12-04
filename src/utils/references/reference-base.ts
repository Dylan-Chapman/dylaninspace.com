import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface CachedData<T> {
  cachedAt: number;
  content: T;
}

export interface CacheStats {
  totalPages: number;
  pages: Array<{
    title: string;
    cachedAt: string;
    age: number;
  }>;
}

export interface ReferenceCacheConfig<T> {
  /** Name of the cache directory (e.g., 'wikipedia', 'sep') */
  cacheName: string;

  /** Cache duration in days */
  cacheDays: number;

  /** Fetch function that retrieves content from the source */
  fetchContent: (key: string, options?: any) => Promise<T>;

  /** Extract display title from content for cache stats */
  getTitle: (content: T) => string;

  /** Optional: Transform key to cache filename (default: sanitize) */
  keyToFilename?: (key: string) => string;
}

export class ReferenceCache<T> {
  private cacheDir: string;
  private config: ReferenceCacheConfig<T>;

  constructor(config: ReferenceCacheConfig<T>) {
    this.config = config;
    this.cacheDir = path.join(__dirname, ".cache", config.cacheName);
  }

  private sanitizeKey(key: string): string {
    return key.replace(/[^a-z0-9]/gi, "_").toLowerCase();
  }

  private getCacheFile(key: string): string {
    const filename = this.config.keyToFilename
      ? this.config.keyToFilename(key)
      : this.sanitizeKey(key);
    return path.join(this.cacheDir, `${filename}.json`);
  }

  /**
   * Fetch content with caching
   */
  async fetch(key: string, options?: any): Promise<T> {
    const cacheFile = this.getCacheFile(key);

    // Try to read from cache
    try {
      const cached = await fs.readFile(cacheFile, "utf-8");
      const data: CachedData<T> = JSON.parse(cached);

      // Check if cache is still fresh
      const cacheAge = Date.now() - data.cachedAt;
      const maxAge = this.config.cacheDays * 24 * 60 * 60 * 1000;

      if (cacheAge < maxAge) {
        console.log(`[${this.config.cacheName} Cache] Hit: ${key}`);
        return data.content;
      }
    } catch (err) {
      // Cache miss or error, continue to fetch
    }

    // Fetch from source
    console.log(`[${this.config.cacheName} Cache] Fetching: ${key}`);

    try {
      const content = await this.config.fetchContent(key, options);

      // Write to cache
      await fs.mkdir(this.cacheDir, { recursive: true });
      const cachedData: CachedData<T> = {
        cachedAt: Date.now(),
        content,
      };
      await fs.writeFile(cacheFile, JSON.stringify(cachedData, null, 2));

      return content;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(
        `[${this.config.cacheName} Cache] Error fetching ${key}:`,
        errorMessage
      );

      // Try to return stale cache if available
      try {
        const stale = await fs.readFile(cacheFile, "utf-8");
        const data: CachedData<T> = JSON.parse(stale);
        console.warn(
          `[${this.config.cacheName} Cache] Using stale cache for: ${key}`
        );
        return data.content;
      } catch {
        // No cache available, throw original error
        throw error;
      }
    }
  }

  /**
   * Clear cache for specific key or entire cache
   */
  async clear(key?: string): Promise<void> {
    if (key) {
      const cacheFile = this.getCacheFile(key);
      await fs.unlink(cacheFile);
      console.log(`[${this.config.cacheName} Cache] Cleared: ${key}`);
    } else {
      await fs.rm(this.cacheDir, { recursive: true, force: true });
      console.log(`[${this.config.cacheName} Cache] Cleared all cache`);
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<CacheStats> {
    try {
      const files = await fs.readdir(this.cacheDir);
      const stats: CacheStats = {
        totalPages: files.length,
        pages: [],
      };

      for (const file of files) {
        const filePath = path.join(this.cacheDir, file);
        const content = await fs.readFile(filePath, "utf-8");
        const data: CachedData<T> = JSON.parse(content);
        stats.pages.push({
          title: this.config.getTitle(data.content),
          cachedAt: new Date(data.cachedAt).toISOString(),
          age: Math.floor((Date.now() - data.cachedAt) / (1000 * 60 * 60 * 24)),
        });
      }

      return stats;
    } catch {
      return { totalPages: 0, pages: [] };
    }
  }
}
