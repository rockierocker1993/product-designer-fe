import { addTemplate } from "../../../store/canvasItemSlice.js";
import { searchTemplate } from "../../../api/designDataToolsApi";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useAssetBrowser } from "../hooks/leftbar/useAssetBrowser.js";

const Templates = () => {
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
  } = useAssetBrowser(searchTemplate, "template", addTemplate);

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search templates...",
      }}
      categoryFilter={{
        categoryName: "TEMPLATE",
        selectedCategory,
        handleCategoryChange,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          itemLabel="templates"
          renderPreview={(template) => template.urlThumbnail ? (
            <img src={template.urlThumbnail} alt={template.name} />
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

export default Templates;
