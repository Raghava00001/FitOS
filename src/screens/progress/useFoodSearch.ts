// Debounced Open Food Facts search for the Nutrition panel.
import { useEffect, useRef, useState } from "react";
import {
  buildFoodSearchUrl,
  describeFoodLookupError,
  FoodSearchResult,
  FoodServiceError,
  normalizeSearchResults
} from "../../engine/food";

const DEBOUNCE_MS = 500;
const MIN_QUERY_LENGTH = 2;

export const useFoodSearch = () => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Set when a barcode result fills the box, so that query change does not trigger a new search.
  const skipNextSearchRef = useRef(false);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }

    let cancelled = false;
    const timeout = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(buildFoodSearchUrl(trimmed));
        if (!response.ok) throw new FoodServiceError(response.status);
        const next = normalizeSearchResults(await response.json());
        if (cancelled) return;
        setResults(next);
        if (next.length === 0) setError("No matching foods found. Try a broader search term.");
      } catch (err) {
        if (cancelled) return;
        setResults([]);
        setError(describeFoodLookupError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query]);

  /** Shows a single known result (e.g. from a barcode scan) without hitting search. */
  const showResult = (result: FoodSearchResult) => {
    // Only skip if the query actually changes; otherwise the effect never runs to clear the flag.
    skipNextSearchRef.current = result.name !== query;
    setQuery(result.name);
    setResults([result]);
    setError("");
  };

  return { query, setQuery, results, loading, error, setError, showResult };
};
