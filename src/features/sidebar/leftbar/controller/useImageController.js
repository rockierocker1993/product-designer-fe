import { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { searchImages } from "../../../../api/designDataToolsApi";
import { addImage } from "../../../../store/canvasItemSlice.js";
import { usePagedDesignSearch } from "../../hooks/usePagedDesignSearch";

export const useImageController = () => {
  const dispatch = useDispatch();
  const search = usePagedDesignSearch(searchImages);
  const [uploadImagesPreview, setUploadImagesPreview] = useState([]);
  const { setItems, setSelectedCategory } = search;

  const handleImageClick = useCallback((image) => {
    dispatch(addImage({ type: "image", data: image.toJSON() }));
  }, [dispatch]);

  const onUpload = useCallback((upload) => {
    setSelectedCategory("Uploads");
    setUploadImagesPreview((previousUploads) => [...previousUploads, upload]);
  }, [setSelectedCategory]);

  const onSuccessUpload = useCallback((id, image) => {
    setUploadImagesPreview((previousUploads) =>
      previousUploads.filter((upload) => String(upload.id) !== String(id))
    );
    setItems((previousItems) => {
      if (previousItems.some((previousImage) => previousImage.id === image.id)) {
        return previousItems;
      }
      return [image, ...previousItems];
    });
  }, [setItems]);

  const onFailedUpload = useCallback((id) => {
    setUploadImagesPreview((previousUploads) =>
      previousUploads.filter((upload) => String(upload.id) !== String(id))
    );
  }, []);

  return {
    ...search,
    uploadImagesPreview,
    handleImageClick,
    onUpload,
    onSuccessUpload,
    onFailedUpload,
    handleCategoryChange: search.setSelectedCategory,
  };
};
