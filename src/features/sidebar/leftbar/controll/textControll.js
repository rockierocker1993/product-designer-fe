import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { searchText } from "../../../../api/designDataToolsApi";
import { addText } from "../../../../store/CanvasAddItem";
import { usePagedDesignSearch } from "../../hooks/usePagedDesignSearch";

export const useTextControll = () => {
  const dispatch = useDispatch();
  const search = usePagedDesignSearch(searchText);

  const handleTextClick = useCallback((text) => {
    dispatch(addText({
      type: "text",
      data: { ...text.toJSON(), text: "Your Design" },
    }));
  }, [dispatch]);

  const handleAddText = useCallback(() => {
    dispatch(addText({
      type: "text",
      data: { text: "Your Design Here  " },
    }));
  }, [dispatch]);

  return {
    ...search,
    handleCategoryChange: search.setSelectedCategory,
    handleTextClick,
    handleAddText,
  };
};
