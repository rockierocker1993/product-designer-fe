import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
    getCategory,
} from "../api/categoryApi";

export const CategoryFilter = ({
    selectedCategory,
    categoryName,
    handleCategoryChange,
}) => {
    const [categoryItems, setCategoryItems] = useState([]);
    const [categoryError, setCategoryError] = useState(false);
    const [showCategoryScrollButtons, setShowCategoryScrollButtons] = useState(false);
    const tabListRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        const fetchCategories = async () => {
            try {
                const items = await getCategory(categoryName);
                if (!cancelled) {
                    setCategoryItems(items ?? []);
                    setCategoryError(false);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(`Unable to load ${categoryName} categories:`, error);
                    setCategoryError(true);
                }
            }
        };

        fetchCategories();

        return () => {
            cancelled = true;
        };
    }, [categoryName]);

    const activeCategory = selectedCategory ?? "";

    // Scroll category tabs
    const scrollCategoryTabs = (direction) => {
        const container = tabListRef.current;

        if (!container) return;

        container.scrollBy({
            left: direction * 180,
            behavior: "smooth",
        });
    };
    // Detect category overflow
    useEffect(() => {
        const updateCategoryOverflowState = () => {
            const container = tabListRef.current;

            if (!container) {
                setShowCategoryScrollButtons(false);
                return;
            }

            setShowCategoryScrollButtons(
                container.scrollWidth > container.clientWidth + 1
            );
        };

        updateCategoryOverflowState();

        window.addEventListener("resize", updateCategoryOverflowState);

        return () => {
            window.removeEventListener(
                "resize",
                updateCategoryOverflowState
            );
        };
    }, [categoryItems.length, selectedCategory]);

    return (
        <div className="sidebar-tabs-scroll">
            {showCategoryScrollButtons && (
                <button
                    type="button"
                    className="sidebar-tab-arrow"
                    onClick={() => scrollCategoryTabs(-1)}
                    aria-label="Scroll categories left"
                >
                    <ChevronLeft size={12} />
                </button>
            )}

            <div ref={tabListRef} className="sidebar-tabs">
                <button
                    type="button"
                    className={`sidebar-tab-btn ${activeCategory === "" ? "active" : ""}`}
                    onClick={() => handleCategoryChange("")}
                    aria-pressed={activeCategory === ""}
                >
                    All
                </button>

                {categoryItems.map((category) => (
                    <button
                        key={category.category}
                        type="button"
                        className={`sidebar-tab-btn ${activeCategory === category.category ? "active" : ""
                            }`}
                        onClick={() => handleCategoryChange(category.category)}
                        aria-pressed={activeCategory === category.category}
                        title={`Filter ${category.category}`}
                    >
                        {category.category}
                    </button>
                ))}
            </div>

            {showCategoryScrollButtons && (
                <button
                    type="button"
                    className="sidebar-tab-arrow"
                    onClick={() => scrollCategoryTabs(1)}
                    aria-label="Scroll categories right"
                >
                    <ChevronRight size={14} />
                </button>
            )}
            {categoryError && (
                <span className="visually-hidden" role="alert">
                    Unable to load categories.
                </span>
            )}
        </div>
    );
}