import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { generatePreasignedUploadImage } from "../api/storageApi";
import { convertImageToWebp } from "../utils/imageConverter";
import { getImageDimensions } from "../utils/imageUtil";
import { uploadToS3 } from "../utils/s3Upload";
import "../assets/css/image-upload-webp.css";

export const ImageUploadWebp = ({ onSuccess, onFailed, onProgress, onUpload, maxWidth, isMultipleSelect }) => {
  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [previews, setPreviews] = useState([]);

  useEffect(() => () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];
  }, []);

  const handleUpload = async (file, id) => {
    let previewUrl;
    try {
      const { width } = await getImageDimensions(file);
      const webpWidth = maxWidth ? Math.min(width, maxWidth) : width;
      const webpFile = await convertImageToWebp(file, webpWidth, null, 0.85);
      previewUrl = URL.createObjectURL(webpFile);
      onUpload?.({ id, preview: previewUrl });
      
      const [preassignedUpload] = await Promise.all([
        generatePreasignedUploadImage(webpFile.name),
      ]);
      const uploadDetails = preassignedUpload?.data;

      if (
        !uploadDetails?.uploadUrl ||
        !uploadDetails?.method ||
        !uploadDetails?.publicUrl ||
        !uploadDetails?.objectKey
      ) {
        throw new Error("Unable to create image upload URLs.");
      }
      
      const uploadResults = await Promise.allSettled([
        uploadToS3(
          uploadDetails.uploadUrl,
          uploadDetails.method,
          webpFile,
          (progress) => onProgress?.(id, progress),
        )
      ]);
      
      const failedUpload = uploadResults.find(
        (result) => result.status === "rejected",
      );
      
      if (failedUpload) throw failedUpload.reason;
      
      onSuccess?.(id, uploadDetails);
    
    } catch (error) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      onFailed?.(id, error);
      setErrorMessage(error.message || "An error occurred during the upload.");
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

    if (validFiles.length === 0) return;
    const uploads = validFiles.map((file) => ({ file, id: crypto.randomUUID() }));
    const nextPreviews = [];
    try {
      uploads.forEach(({ id, file }) => {
        nextPreviews.push({ id, name: file.name, preview: URL.createObjectURL(file) });
      });
      if (!isMultipleSelect) {
        previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        previewUrlsRef.current = [];
      }
      previewUrlsRef.current.push(...nextPreviews.map(({ preview }) => preview));
      setPreviews((current) => [...(isMultipleSelect ? current : []), ...nextPreviews]);
    } catch (error) {
      nextPreviews.forEach(({ preview }) => URL.revokeObjectURL(preview));
      console.error("Unable to create image previews:", error);
      setErrorMessage("Unable to display image previews. Uploading will continue.");
    }

    const uploadResults = await Promise.allSettled(
      uploads.map(({ file, id }) => handleUpload(file, id)),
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
        multiple={isMultipleSelect}
        hidden
        onChange={handleFileChange}
      />
      {previews.length > 0 && (
        <ul className="image-upload-webp-previews" aria-label="Image previews">
          {previews.map(({ id, name, preview }) => (
            <li className="image-upload-webp-preview" key={id}>
              <img src={preview} alt={`Preview of ${name}`} />
              <span title={name}>{name}</span>
            </li>
          ))}
        </ul>
      )}
      {errorMessage && (
        <p className="load-more-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
};
