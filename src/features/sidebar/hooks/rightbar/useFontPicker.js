import { fetchFonts } from "./useRightbar";
import { usePagedDesignSearch } from "../usePagedDesignSearch";

export const useFontPicker = () => {
  const search = usePagedDesignSearch(fetchFonts, 10);

  return {
    ...search,
    fonts: search.items,
    handleCategoryChange: search.setSelectedCategory,
  };
};
