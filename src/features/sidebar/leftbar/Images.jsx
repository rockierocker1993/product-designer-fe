import { useDispatch } from "react-redux";
import { Plus } from "lucide-react";
import {
  useImageControll,
} from "./controll/imagesControll";

import { PanelShell } from "../";
import { CardPreviewAnimationSkeleton, UploadImageSkeleton } from "../../../components/SkeletonAnimation";

const SKELETON_ANIMATION_SIZE = 9;

const Images = () => {
  const {
    // Search
    searchTerm,
    setSearchTerm,

    // Category
    selectedCategory,
    categoryItems,
    setCategoryItems,

    // Upload
    uploadImagesPreview,

    // Images
    imageItems,

    // Loading
    loading,
    hasMore,

    // Error
    error,
    loadMoreError,

    // Actions
    loadMore,

    // Refs
    scrollContainerRef,
    loadMoreRef,

    // Handlers
    handleImageClick,
    onProgressUpload,
    onUpload,
    onSuccessUpload,
    onFailedUpload,
    handleCategoryChange
  } = useImageControll();

  return (
    <PanelShell
      search={{
        searchTerm: searchTerm,
        setSearchTerm: setSearchTerm,
        placeholder: "Search images...",
      }}
      categoryFilter={{
        categoryName: "IMAGE",
        selectedCategory: selectedCategory,
        categoryItems: categoryItems,
        setCategoryItems: setCategoryItems,
        handleCategoryChange: handleCategoryChange
      }}
      uploadImage={{
        onProgress: onProgressUpload,
        onUpload: onUpload,
        onSuccess: onSuccessUpload,
        onFailed: onFailedUpload,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <div className="sidebar-grid">
          {imageItems.length > 0 && (
            <>
              {uploadImagesPreview?.length > 0 &&
                uploadImagesPreview.map((item) => (
                  <UploadImageSkeleton
                    key={item.id}
                    imagePreview={item.preview}
                  />
                ))
              }
              {
                imageItems.map((image) => (
                  <div
                    key={image.id}
                    className="sidebar-card-btn"
                    onClick={() => handleImageClick(image)}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        handleImageClick(image.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    title={image.name}
                  >
                    <div className="sidebar-card-preview">
                      {image.urlThumbnail ? (
                        <img src={image.urlThumbnail} alt={image.name} />
                      ) : (
                        <div className="item-placeholder">
                          <svg
                            width="40"
                            height="40"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                          >
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                          </svg>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="sidebar-card-action"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleImageClick(image.id);
                      }}
                      aria-label={`Add ${image.name}`}
                      title={`Add ${image.name}`}
                    >
                      <Plus size={12} strokeWidth={2.5} />
                    </button>
                  </div>
                ))
              }

              {/* Infinite scroll trigger */}
              {hasMore && (
                <div
                  ref={loadMoreRef}
                  className="load-more-trigger"
                />
              )}
            </>
          )}
          {loading && !error && (
            <CardPreviewAnimationSkeleton count={SKELETON_ANIMATION_SIZE} />
          )}
          {loadMoreError && (
            <div className="load-more-error">
              <span>Failed to load more images.</span>
              <button type="button" onClick={loadMore}>
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
      <div style={{ marginBottom: 4 }}></div>
    </PanelShell>
  );
};

export default Images;
