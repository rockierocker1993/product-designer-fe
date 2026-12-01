

import { addImage } from "../../../../store/CanvasAddItem";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { searchImages } from "../../../../api/designDataToolsApi";
import { useDispatch } from "react-redux";

const PAGE_SIZE = 30;

export const useImageControll = () => {
  // ------------------------------------
  // Search & Category
  // ------------------------------------

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categoryItems, setCategoryItems] = useState([]);

  // ------------------------------------
  // Upload Preview
  // ------------------------------------

  const [uploadImagesPreview, setUploadImagesPreview] = useState([]);

  // ------------------------------------
  // Image Data
  // ------------------------------------

  const [imageItems, setImageItems] = useState([]);

  // ------------------------------------
  // Loading & Error
  // ------------------------------------

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // ------------------------------------
  // DOM Refs
  // ------------------------------------

  const scrollContainerRef = useRef(null);
  const loadMoreRef = useRef(null);
  const observerRef = useRef(null);

  // ------------------------------------
  // Pagination Refs
  // ------------------------------------

  const pageRef = useRef(1);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  // ------------------------------------
  // Fetch Images
  // ------------------------------------

  const fetchImages = useCallback(
    async (page) => {
      return searchImages(
        page,
        PAGE_SIZE,
        searchTerm,
        selectedCategory
      );
    },
    [searchTerm, selectedCategory]
  );

  // ------------------------------------
  // Fetch First Page
  // ------------------------------------

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestIdRef.current;

    const fetchFirstPage = async () => {
      pageRef.current = 1;
      loadingMoreRef.current = false;

      setImageItems([]);
      setHasMore(true);
      setLoading(true);
      setLoadingMore(false);
      setError(null);
      setLoadMoreError(false);

      try {
        const items = await fetchImages(1);

        if (cancelled || requestId !== requestIdRef.current) {
          return;
        }

        setImageItems(items);
        setHasMore(items.length >= PAGE_SIZE);

      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) {
          return;
        }

        setImageItems([]);
        setHasMore(false);
        setError(err);

      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    };

    fetchFirstPage();

    return () => {
      cancelled = true;
    };
  }, [fetchImages]);

  // ------------------------------------
  // Load More
  // ------------------------------------

  const loadMore = useCallback(async () => {
    if (
      loading ||
      loadingMoreRef.current ||
      !hasMore
    ) {
      return;
    }

    const requestId = requestIdRef.current;
    const nextPage = pageRef.current + 1;

    loadingMoreRef.current = true;

    setLoadingMore(true);
    setLoadMoreError(false);

    try {
      const items = await fetchImages(nextPage);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setImageItems((previousItems) => [
        ...previousItems,
        ...items,
      ]);

      pageRef.current = nextPage;

      setHasMore(items.length >= PAGE_SIZE);

    } catch (err) {
      if (requestId === requestIdRef.current) {
        setLoadMoreError(true);
      }

    } finally {
      if (requestId === requestIdRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [loading, hasMore, fetchImages]);

  // ------------------------------------
  // Infinite Scroll Observer
  // ------------------------------------

  useEffect(() => {
    const target = loadMoreRef.current;
    const root = scrollContainerRef.current;

    if (!target || !root || loading || !hasMore) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMore();
        }
      },
      {
        root,
        rootMargin: "150px",
        threshold: 0,
      }
    );

    observerRef.current = observer;
    observer.observe(target);

    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [loadMore, loading, hasMore, imageItems.length]);



  // Handle image selection
  const handleImageClick = (image) => {
    useDispatch(addImage({ type: "image", data: image.toJSON() }));
  };


  // HandleUploadImage
  const onProgressUpload = async (progress) => {
  }
  const onUpload = async (upload) => {
    selectedCategory !== "Uploads" && setSelectedCategory("Uploads");
    setUploadImagesPreview(prev => [
      ...prev,
      upload
    ]);
  }
  const onSuccessUpload = async (id, imageItem) => {
    setUploadImagesPreview(prev =>
      prev.filter(item => String(item.id) !== String(id))
    );
    setImageItems(prev => {
      if (prev.some(item => item.id === imageItem.id)) {
        return prev;
      }
      prev.unshift(imageItem);
      return prev;
    });
  }
  const onFailedUpload = async () => {
  }

  const handleCategoryChange = async (category) => {
    setSelectedCategory(category);
  }

  // ------------------------------------
  // Return
  // ------------------------------------

  return {
    // Search
    searchTerm,
    setSearchTerm,

    // Category
    selectedCategory,
    categoryItems,
    setCategoryItems,

    // Upload
    uploadImagesPreview,

    // Images
    imageItems,

    // Loading
    loading,
    hasMore,

    // Error
    error,
    loadMoreError,

    // Actions
    loadMore,

    // Refs
    scrollContainerRef,
    loadMoreRef,

    // Handlers
    handleImageClick,
    onProgressUpload,
    onUpload,
    onSuccessUpload,
    onFailedUpload,
    handleCategoryChange
  };
};
