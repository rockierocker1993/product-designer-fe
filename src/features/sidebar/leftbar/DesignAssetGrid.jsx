import { Plus } from "lucide-react";
import { CardPreviewAnimationSkeleton } from "../../../components/SkeletonAnimation";

export const AssetPreviewPlaceholder = () => (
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
);

const DesignAssetGrid = ({
  items,
  beforeItems,
  itemLabel,
  renderPreview,
  onSelect,
  hasMore,
  loadMoreRef,
  loading,
  error,
  loadMoreError,
  onLoadMore,
  onRetrySearch,
}) => (
  <div className="sidebar-grid">
    {beforeItems}
    {items.map((item) => (
      <div
        key={item.id}
        className="sidebar-card-btn"
        onClick={() => onSelect(item)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(item);
          }
        }}
        role="button"
        tabIndex={0}
        title={item.name}
      >
        <div className="sidebar-card-preview">{renderPreview(item)}</div>
        <button
          type="button"
          className="sidebar-card-action"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(item);
          }}
          aria-label={`Add ${item.name}`}
          title={`Add ${item.name}`}
        >
          <Plus size={12} strokeWidth={2.5} />
        </button>
      </div>
    ))}

    {hasMore && items.length > 0 && (
      <div ref={loadMoreRef} className="load-more-trigger" />
    )}

    {loading && !error && (
      <CardPreviewAnimationSkeleton
        count={9}
        className="sidebar"
      />
    )}

    {error && (
      <div className="load-more-error" role="alert">
        <span>Failed to load {itemLabel}.</span>
        <button type="button" onClick={onRetrySearch}>
          Retry
        </button>
      </div>
    )}

    {loadMoreError && (
      <div className="load-more-error" role="alert">
        <span>Failed to load more {itemLabel}.</span>
        <button type="button" onClick={onLoadMore}>
          Retry
        </button>
      </div>
    )}
  </div>
);

export default DesignAssetGrid;
