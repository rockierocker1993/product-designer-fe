import { useState } from "react";

import "../../../assets/css/font-picker.css";

import { CardPreviewAnimationSkeleton } from "../../../components/SkeletonAnimation";
import PanelShell from "../../../components/PanelShell";
import { FontItem } from "../../../components/FontItem";

import { useFontPickerController } from "./controll/fontPickerControll";
import CollapsibleSection from "../../../components/CollapsibleSection";

const SKELETON_ANIMATION_SIZE = 9;

const FontPicker = ({ onSelect }) => {
    const [recentlyUsedFonts, setRecentlyUsedFonts] = useState([]);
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

    const handleFontSelect = (font) => {
        setRecentlyUsedFonts(prev => [
            font,
            ...prev.filter(item => item?.name !== font?.name)
        ]);
        onSelect?.(font);
    };

    const recentlyUsedFontAction = (
        <CollapsibleSection title="Recently Used" defaultCollapsed={true}>
            {recentlyUsedFonts.length > 0 && (
                <>
                    {(() => {
                        const items = [];
                        const maxList = recentlyUsedFonts.length > 10 ? 10 : recentlyUsedFonts.length;
                        for (let i = 0; i < maxList; i++) {
                            const font = recentlyUsedFonts[i];
                            items.push(
                                <FontItem
                                    key={font?.name}
                                    font={font}
                                    onSelect={() => handleFontSelect(font)}
                                />
                            );
                        }
                        return items;
                    })()}
                </>
            )}
        </CollapsibleSection>
    );
    return (
        <PanelShell
            search={{
                searchTerm,
                setSearchTerm,
                placeholder: "Search fonts..."
            }}
            customAction={recentlyUsedFontAction}
            categoryFilter={{
                categoryName: "FONT",
                selectedCategory,
                handleCategoryChange
            }}
        >
            <div className="sidebar-showcase-content" ref={scrollContainerRef}>
                {fonts.length > 0 && (
                    <>
                        {fonts.map((font, index) => (
                            <FontItem
                                key={index}
                                font={font}
                                onSelect={() => handleFontSelect(font)}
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
