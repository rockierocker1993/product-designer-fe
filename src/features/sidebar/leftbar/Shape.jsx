import { addShape } from "../../../store/canvasItemSlice.js";
import { searchShape } from "../../../api/designDataToolsApi";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useAssetBrowser } from "../hooks/leftbar/useAssetBrowser.js";

const Shape = () => {
  const {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    items,
    loading,
    error,
    loadMoreError,
    hasMore,
    scrollContainerRef,
    loadMoreRef,
    loadMore,
    retrySearch,
    handleCategoryChange,
    handleSelect,
  } = useAssetBrowser(searchShape, "shape", addShape);

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search shapes...",
      }}
      categoryFilter={{
        categoryName: "SHAPE",
        selectedCategory,
        handleCategoryChange,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          itemLabel="shapes"
          renderPreview={(shape) => shape.svg ? (
            <div
              className="svg-preview"
              dangerouslySetInnerHTML={{ __html: shape.svg }}
            />
          ) : <AssetPreviewPlaceholder />}
          onSelect={handleSelect}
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

export default Shape;
