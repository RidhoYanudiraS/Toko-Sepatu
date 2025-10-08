// lib/cloudinary.ts

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface CloudinaryUploadOptions {
  folder?: string;
  quality?: string | number;
  format?: string;
}

class CloudinaryUploader {
  private cloudName = "dc32zhlzl";
  private apiKey = "431839691295472";
  private apiSecret = "Py_vtpsRHPkNhvjzecHkVekr5po";

  /**
   * Upload image to Cloudinary with signed upload
   */
  async uploadImage(
    file: File,
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult> {
    try {
      const timestamp = Math.round(Date.now() / 1000).toString();

      // Parameters for signature
      const paramsToSign: Record<string, string> = {
        timestamp,
      };

      if (options.folder) paramsToSign.folder = options.folder;
      if (options.quality) paramsToSign.quality = options.quality.toString();
      if (options.format) paramsToSign.format = options.format;

      // Generate signature
      const signature = await this.generateSignature(paramsToSign);

      // Create FormData
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", this.apiKey);
      formData.append("timestamp", timestamp);
      formData.append("signature", signature);

      // Add optional parameters to FormData
      if (options.folder) {
        formData.append("folder", options.folder);
      }
      if (options.quality) {
        formData.append("quality", options.quality.toString());
      }
      if (options.format) {
        formData.append("format", options.format);
      }

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          `Upload failed: ${error.error?.message || "Unknown error"}`
        );
      }

      const result: CloudinaryUploadResult = await response.json();
      return result;
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      throw error;
    }
  }

  /**
   * Upload multiple images
   */
  async uploadMultipleImages(
    files: FileList | File[],
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult[]> {
    const uploadPromises = Array.from(files).map((file) =>
      this.uploadImage(file, options)
    );
    return Promise.all(uploadPromises);
  }

  /**
   * Upload with progress tracking
   */
  async uploadImageWithProgress(
    file: File,
    onProgress: (progress: number) => void,
    options: CloudinaryUploadOptions = {}
  ): Promise<CloudinaryUploadResult> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", this.apiKey);
      formData.append("timestamp", Math.round(Date.now() / 1000).toString());
      formData.append("upload_preset", "ml_default"); // Use default preset

      if (options.folder) formData.append("folder", options.folder);
      if (options.quality)
        formData.append("quality", options.quality.toString());
      if (options.format) formData.append("format", options.format);

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          onProgress(progress);
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status === 200) {
          const result: CloudinaryUploadResult = JSON.parse(xhr.responseText);
          resolve(result);
        } else {
          const error = JSON.parse(xhr.responseText);
          reject(
            new Error(
              `Upload failed: ${error.error?.message || "Unknown error"}`
            )
          );
        }
      });

      xhr.addEventListener("error", () => {
        reject(new Error("Upload failed due to network error"));
      });

      xhr.open(
        "POST",
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`
      );
      xhr.send(formData);
    });
  }

  /**
   * Generate optimized image URL
   */
  getOptimizedUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      quality?: string | number;
      format?: string;
      crop?: string;
    } = {}
  ): string {
    let transformation = "";

    if (options.width) transformation += `w_${options.width},`;
    if (options.height) transformation += `h_${options.height},`;
    if (options.quality) transformation += `q_${options.quality},`;
    if (options.format) transformation += `f_${options.format},`;
    if (options.crop) transformation += `c_${options.crop},`;

    // Remove trailing comma
    transformation = transformation.replace(/,$/, "");

    const baseUrl = `https://res.cloudinary.com/${this.cloudName}/image/upload`;

    if (transformation) {
      return `${baseUrl}/${transformation}/${publicId}`;
    }

    return `${baseUrl}/${publicId}`;
  }

  /**
   * Generate SHA-1 signature for Cloudinary API
   */
  private async generateSignature(
    params: Record<string, string>
  ): Promise<string> {
    // Sort parameters alphabetically and create query string
    const sortedParams = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join("&");

    // Append API secret
    const stringToSign = sortedParams + this.apiSecret;

    // Generate SHA-1 hash
    const encoder = new TextEncoder();
    const data = encoder.encode(stringToSign);
    const hashBuffer = await crypto.subtle.digest("SHA-1", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return hashHex;
  }

  /**
   * Validate image file
   */
  validateImageFile(
    file: File,
    maxSizeMB: number = 10
  ): { isValid: boolean; error?: string } {
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
    ];
    const maxSize = maxSizeMB * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: "File type not allowed. Use JPG, PNG, GIF, or WebP.",
      };
    }

    if (file.size > maxSize) {
      return {
        isValid: false,
        error: `File too large. Maximum size: ${maxSizeMB}MB`,
      };
    }

    return { isValid: true };
  }
}

// Create singleton instance
export const cloudinaryUploader = new CloudinaryUploader();

// Export utility functions
export const uploadImage = (file: File, options?: CloudinaryUploadOptions) =>
  cloudinaryUploader.uploadImage(file, options);

export const uploadMultipleImages = (
  files: FileList | File[],
  options?: CloudinaryUploadOptions
) => cloudinaryUploader.uploadMultipleImages(files, options);

export const uploadImageWithProgress = (
  file: File,
  onProgress: (progress: number) => void,
  options?: CloudinaryUploadOptions
) => cloudinaryUploader.uploadImageWithProgress(file, onProgress, options);

export const getOptimizedUrl = (
  publicId: string,
  options?: {
    width?: number;
    height?: number;
    quality?: string | number;
    format?: string;
    crop?: string;
  }
) => cloudinaryUploader.getOptimizedUrl(publicId, options);

export const validateImageFile = (file: File, maxSizeMB?: number) =>
  cloudinaryUploader.validateImageFile(file, maxSizeMB);
