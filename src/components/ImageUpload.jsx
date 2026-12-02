import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { generatePreasignedUploadImage } from "../api/storageApi";
import { uploadImage } from "../api/designDataToolsApi";
import { convertImageToWebp } from "../utils/imageConverter";
import { getImageDimensions } from "../utils/imageUtil";
import { uploadToS3 } from "../utils/s3Upload";

export const ImageUpload = ({ onSuccess, onFailed, onProgress, onUpload }) => {
  const fileInputRef = useRef(null);
  const [errorMessage, setErrorMessage] = useState("");

  const handleUpload = async (file, id) => {
    let previewUrl;
    try {
      const webpFile = await convertImageToWebp(file, 100, null, 0.85);
      previewUrl = URL.createObjectURL(webpFile);
      onUpload?.({ id, preview: previewUrl });
      const { width, height } = await getImageDimensions(file);

      const [originalUpload, thumbnailUpload] = await Promise.all([
        generatePreasignedUploadImage(file.name),
        generatePreasignedUploadImage(webpFile.name),
      ]);
      const originalDetails = originalUpload?.data;
      const thumbnailDetails = thumbnailUpload?.data;

      if (
        !originalDetails?.uploadUrl ||
        !originalDetails?.method ||
        !originalDetails?.publicUrl ||
        !originalDetails?.objectKey ||
        !thumbnailDetails?.uploadUrl ||
        !thumbnailDetails?.method ||
        !thumbnailDetails?.publicUrl ||
        !thumbnailDetails?.objectKey
      ) {
        throw new Error("Unable to create image upload URLs.");
      }

      const uploadResults = await Promise.allSettled([
        uploadToS3(
          originalDetails.uploadUrl,
          originalDetails.method,
          file,
          (progress) => onProgress?.(id, progress),
        ),
        uploadToS3(
          thumbnailDetails.uploadUrl,
          thumbnailDetails.method,
          webpFile,
          (progress) => onProgress?.(id, progress),
        ),
      ]);
      const failedUpload = uploadResults.find(
        (result) => result.status === "rejected",
      );
      if (failedUpload) throw failedUpload.reason;

      const image = await uploadImage(JSON.stringify({
        url: originalDetails.publicUrl,
        urlThumbnail: thumbnailDetails.publicUrl,
        format: file.type,
        width,
        height,
        objectKey: originalDetails.objectKey,
        objectKeyThumbnail: thumbnailDetails.objectKey,
      }));

      if (!image) throw new Error("Unable to save the uploaded image.");
      image.urlThumbnail = previewUrl;
      onSuccess?.(id, image);
    } catch (error) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      onFailed?.(id, error);
      throw error;
    }
  };

  const handleFileChange = async (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;

    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    const invalidCount = files.length - validFiles.length;
    setErrorMessage(
      invalidCount > 0 ? `${invalidCount} selected file(s) are not images.` : "",
    );

    const uploadResults = await Promise.allSettled(
      validFiles.map((file) => handleUpload(file, crypto.randomUUID())),
    );
    const failedCount = uploadResults.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount > 0) {
      setErrorMessage(`${failedCount} image upload(s) failed. Please try again.`);
    }
  };

  return (
    <div>
      <button
        className="chip-btn width-full content-left"
        type="button"
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload size={14} />
        Upload
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFileChange}
      />
      {errorMessage && (
        <p className="load-more-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
};
