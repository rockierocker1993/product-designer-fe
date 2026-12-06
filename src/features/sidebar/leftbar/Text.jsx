import { Heading, Heading4, TextInitialIcon } from "lucide-react";
import { PanelShell } from "../";
import DesignAssetGrid, { AssetPreviewPlaceholder } from "./DesignAssetGrid";
import { useTextControll } from "./controll/textControll";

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
          <button
            className="chip-btn width-full content-left"
            type="button"
            onClick={handleAddParagraphText}
          >
            <Heading size={14} />
            Add Headline
          </button>
          <button
            className="chip-btn width-full content-left"
            type="button"
            onClick={handleAddParagraphText}
          >
            <TextInitialIcon size={14} />
            Add Paragraph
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
