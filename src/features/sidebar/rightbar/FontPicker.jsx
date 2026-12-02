
import "../../../assets/css/font-picker.css";

import { CardPreviewAnimationSkeleton } from "../../../components/SkeletonAnimation";
import PanelShell from "../../../components/PanelShell";
import { FontItem } from "../../../components/FontItem";

import { useFontPickerController } from "./controll/fontPickerControll";

const SKELETON_ANIMATION_SIZE = 9;

const FontPicker = ({ onSelect }) => {
    
    const {
        selectedCategory,
        searchTerm,
        fonts,
        hasMore,
        loading,
        loadingMore,
        error,
        loadMoreError,

        setSearchTerm,

        handleCategoryChange,
        loadMore,
        retrySearch,

        scrollContainerRef,
        loadMoreRef
    } = useFontPickerController();

    return (
        <PanelShell
            search={{
                searchTerm,
                setSearchTerm,
                placeholder: "Search fonts..."
            }}
            categoryFilter={{
                categoryName: "FONT",
                selectedCategory,
                handleCategoryChange
            }}
        >
            <div className="sidebar-showcase-content" ref={scrollContainerRef}>
                {fonts.length > 0 && (
                    <>
                        {fonts.map(font => (
                            <FontItem
                                key={font?.name}
                                font={font}
                                selected={font?.selected}
                                onSelect={() => onSelect?.(font)}
                            />
                        ))}

                        {hasMore && (
                            <div
                                ref={loadMoreRef}
                                className="load-more-trigger"
                            />
                        )}
                    </>
                )}

                {loading && !error && (
                    <CardPreviewAnimationSkeleton
                        count={SKELETON_ANIMATION_SIZE}
                        className="sidebar"
                    />
                )}

                {error && (
                    <div className="load-more-error" role="alert">
                        <span>Failed to load fonts.</span>
                        <button
                            type="button"
                            onClick={retrySearch}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {loadMoreError && (
                    <div className="load-more-error">
                        <span>Failed to load more fonts.</span>
                        <button
                            type="button"
                            onClick={loadMore}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Retry"}
                        </button>
                    </div>
                )}
            </div>

            <div style={{ marginBottom: 4 }} />
        </PanelShell>
    );
};

export default FontPicker;
