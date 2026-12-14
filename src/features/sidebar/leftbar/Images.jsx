import { PanelShell } from "../";
import { UploadImageSkeleton } from "../../../components/SkeletonAnimation";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useImageController } from "./controller/useImageController";

const Images = () => {
  const {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    items,
    uploadImagesPreview,
    loading,
    error,
    loadMoreError,
    hasMore,
    scrollContainerRef,
    loadMoreRef,
    loadMore,
    retrySearch,
    handleImageClick,
    onUpload,
    onSuccessUpload,
    onFailedUpload,
    handleCategoryChange,
  } = useImageController();

  const uploadPreviews = uploadImagesPreview.map((upload) => (
    <UploadImageSkeleton
      key={upload.id}
      id={upload.id}
      imagePreview={upload.preview}
    />
  ));

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search images...",
      }}
      categoryFilter={{
        categoryName: "IMAGE",
        selectedCategory,
        handleCategoryChange,
      }}
      uploadImage={{
        onUpload,
        onSuccess: onSuccessUpload,
        onFailed: onFailedUpload,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          beforeItems={uploadPreviews}
          itemLabel="images"
          renderPreview={(image) => image.urlThumbnail ? (
            <img src={image.urlThumbnail} alt={image.name} />
          ) : <AssetPreviewPlaceholder />}
          onSelect={handleImageClick}
          hasMore={hasMore}
          loadMoreRef={loadMoreRef}
          loading={loading}
          error={error}
          loadMoreError={loadMoreError}
          onLoadMore={loadMore}
          onRetrySearch={retrySearch}
        />
      </div>
      <div style={{ marginBottom: 4 }} />
    </PanelShell>
  );
};

export default Images;
