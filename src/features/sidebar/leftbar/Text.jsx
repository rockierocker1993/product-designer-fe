import { Heading, Heading4, TextIcon, TextInitialIcon } from "lucide-react";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useTextControll } from "./controller/textControll";

const Text = () => {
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
    handleTextClick,
    handleAddParagraphText,
    handleAddSingleLine,
  } = useTextControll();

  return (
    <PanelShell
      search={{
        searchTerm,
        setSearchTerm,
        placeholder: "Search texts...",
      }}
      categoryFilter={{
        categoryName: "TEXT",
        selectedCategory,
        handleCategoryChange,
      }}
      customAction={
        <>
          {/* <button
            className="chip-btn width-full content-left"
            type="button"
            onClick={handleAddSingleLine}
          >
            <TextIcon size={14} />
            Add Single Line
          </button> */}
          <button
            className="chip-btn width-full content-left"
            type="button"
            onClick={handleAddParagraphText}
          >
            <TextInitialIcon size={14} />
            Add Text
          </button>

        </>
      }
    >
      <div className="sidebar-showcase-content" ref={scrollContainerRef}>
        <DesignAssetGrid
          items={items}
          itemLabel="texts"
          renderPreview={(text) => text.urlThumbnail ? (
            <img src={text.urlThumbnail} alt={text.name} />
          ) : <AssetPreviewPlaceholder />}
          onSelect={handleTextClick}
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

export default Text;
