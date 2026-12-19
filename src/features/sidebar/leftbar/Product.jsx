import { addProduct } from "../../../store/canvasItemSlice.js";
import { searchProduct } from "../../../api/designDataToolsApi";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useAssetBrowser } from "../hooks/leftbar/useAssetBrowser.js";

const Product = () => {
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
  } = useAssetBrowser(searchProduct, "product", addProduct);

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search products...",
      }}
      categoryFilter={{
        categoryName: "PRODUCT",
        selectedCategory,
        handleCategoryChange,
      }}
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          itemLabel="products"
          renderPreview={(product) => product.urlThumbnail ? (
            <img src={product.urlThumbnail} alt={product.name} />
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

export default Product;
