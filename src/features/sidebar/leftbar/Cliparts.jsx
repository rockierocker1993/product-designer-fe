import { addClipart } from "../../../store/canvasItemSlice.js";
import { searchCliparts } from "../../../api/designDataToolsApi";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useAssetBrowser } from "../hooks/leftbar/useAssetBrowser.js";

const Cliparts = () => {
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
  } = useAssetBrowser(searchCliparts, "clipart", addClipart);

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search cliparts...",
      }}
      categoryFilter={{
        categoryName: "CLIPART",
        selectedCategory,
        handleCategoryChange,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          itemLabel="cliparts"
          renderPreview={(clipart) => clipart.svg ? (
            <div
              className="svg-preview"
              dangerouslySetInnerHTML={{ __html: clipart.svg }}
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

export default Cliparts;
