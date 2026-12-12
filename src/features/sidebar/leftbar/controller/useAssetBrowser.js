import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { usePagedDesignSearch } from "../../hooks/usePagedDesignSearch";

export const useAssetBrowser = (search, itemType, addItem) => {
  const dispatch = useDispatch();
  const browser = usePagedDesignSearch(search);

  const handleSelect = useCallback((item) => {
    const data = typeof item.toJSON === "function" ? item.toJSON() : { ...item };
    dispatch(addItem({ type: itemType, data }));
  }, [addItem, dispatch, itemType]);

  return {
    ...browser,
    handleCategoryChange: browser.setSelectedCategory,
    handleSelect,
  };
};
