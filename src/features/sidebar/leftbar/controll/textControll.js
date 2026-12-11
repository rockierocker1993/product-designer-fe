import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { searchText } from "../../../../api/designDataToolsApi";
import { addText } from "../../../../store/CanvasAddItem";
import { usePagedDesignSearch } from "../../hooks/usePagedDesignSearch";
import { FABRIC_OBJECT_TYPE } from "../../../../constant";
import { showInputPopup } from "../../../../utils/showInputPopup";

export const useTextControll = () => {
  const dispatch = useDispatch();
  const search = usePagedDesignSearch(searchText);

  const handleTextClick = useCallback((text) => {
    dispatch(addText({
      type: FABRIC_OBJECT_TYPE.TEXT,
      data: { ...text.toJSON(), text: "Your Design" },
    }));
  }, [dispatch]);

  const handleAddParagraphText = useCallback(() => {
    showInputPopup({
      title: "Add Text",
      label: "Text",
      placeholder: "",
      defaultValue: "This is a sample text",
      confirmText: "Confirm",
      cancelText: "Cancel",
      required: true,
    }).then((text) => {
      if (text) {
        dispatch(addText({
          type: FABRIC_OBJECT_TYPE.I_TEXT,
          data: { text },
        }));
      }
    });
  }, [dispatch]);

  const handleAddSingleLine = useCallback(() => {
    dispatch(addText({
      type: FABRIC_OBJECT_TYPE.TEXT,
      data: { text: "This is a sample text"},
    }));
  }, [dispatch]);

  return {
    ...search,
    handleCategoryChange: search.setSelectedCategory,
    handleTextClick,
    handleAddParagraphText,
    handleAddSingleLine,
  };
};
