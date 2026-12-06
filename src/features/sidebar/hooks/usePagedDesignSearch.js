import { useCallback, useEffect, useRef, useState } from "react";

export const usePagedDesignSearch = (search, pageSize = 30) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  const scrollContainerRef = useRef(null);
  const loadMoreRef = useRef(null);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchPage = useCallback(
    (page) => search(page, pageSize, searchTerm, selectedCategory),
    [pageSize, search, searchTerm, selectedCategory],
  );

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestIdRef.current;

    pageRef.current = 1;
    hasMoreRef.current = true;
    loadingRef.current = true;
    loadingMoreRef.current = false;
    setItems([]);
    setHasMore(true);
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    setLoadMoreError(false);

    const fetchFirstPage = async () => {
      try {
        const response = await fetchPage(1);
        if (cancelled || requestId !== requestIdRef.current) return;
        const pageItems = Array.isArray(response) ? response : [];
        setItems(pageItems);
        const moreAvailable = pageItems.length >= pageSize;
        hasMoreRef.current = moreAvailable;
        setHasMore(moreAvailable);
      } catch (requestError) {
        if (cancelled || requestId !== requestIdRef.current) return;

        setItems([]);
        hasMoreRef.current = false;
        setHasMore(false);
        setError(requestError);
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    };

    fetchFirstPage();
    console.log("fetchFirstPage");
    return () => {
      cancelled = true;
      if (requestId === requestIdRef.current) {
        requestIdRef.current += 1;
      }
    };
  }, [fetchPage, pageSize, retryCount]);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || loadingMoreRef.current || !hasMoreRef.current) {
      return;
    }

    const requestId = requestIdRef.current;
    const nextPage = pageRef.current + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(false);

    try {
      const response = await fetchPage(nextPage);
      if (requestId !== requestIdRef.current) return;

      const pageItems = Array.isArray(response) ? response : [];
      setItems((currentItems) => [...currentItems, ...pageItems]);
      pageRef.current = nextPage;

      const moreAvailable = pageItems.length >= pageSize;
      hasMoreRef.current = moreAvailable;
      setHasMore(moreAvailable);
    } catch {
      if (requestId === requestIdRef.current) {
        setLoadMoreError(true);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [fetchPage, pageSize]);

  useEffect(() => {
    const target = loadMoreRef.current;
    const root = scrollContainerRef.current;
    if (!target || !root || loading || !hasMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { root, rootMargin: "150px", threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, items.length, loadMore, loading]);

  const retrySearch = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  return {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
    items,
    setItems,
    loading,
    loadingMore,
    error,
    loadMoreError,
    hasMore,
    scrollContainerRef,
    loadMoreRef,
    loadMore,
    retrySearch,
  };
};
