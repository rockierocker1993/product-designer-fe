import { fetchFonts } from "./rightbarController";
import { usePagedDesignSearch } from "../../hooks/usePagedDesignSearch";

export const useFontPickerController = () => {
  const search = usePagedDesignSearch(fetchFonts, 10);

  return {
    ...search,
    fonts: search.items,
    handleCategoryChange: search.setSelectedCategory,
  };
};
