"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type SearchDoc = {
  slug: string;
  name: string;
  category: string;
  description: string;
  calories: number | null;
  protein: number | null;
  sodium: number | null;
};

export default function SearchClient({
  items,
  initialQuery,
  unavailable,
}: {
  items: SearchDoc[];
  initialQuery: string;
  unavailable: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(Boolean(initialQuery.trim()));

  const q = query.trim().toLowerCase();
  const showResults = submitted || q.length >= 2;

  const results = useMemo(() => {
    if (!q) return [];
    return items
      .filter((item) =>
        (item.name + " " + item.category + " " + item.description).toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [items, q]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const next = q ? "/search/?q=" + encodeURIComponent(query.trim()) : "/search/";
    window.history.replaceState({}, "", next);
  }

  return (
    <main className="container section search-page">
      <div className="search-page-hero">
        <div className="eyebrow">Cook Out Search</div>
        <h1>Find it fast.</h1>
        <p className="muted">
          Search every published menu item, category and description. {unavailable ? "" : items.length + " items indexed."}
        </p>
        <form className="search-page-form" onSubmit={submit}>
          <span aria-hidden="true">⌕</span>
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSubmitted(false);
            }}
            placeholder="Try “burger”, “chicken”, “wrap”, “milkshake”..."
            aria-label="Search Cook Out"
          />
          <button type="submit">SEARCH</button>
        </form>
      </div>

      {unavailable && (
        <div className="search-results">
          <div className="search-empty">
            <h3>Search is temporarily unavailable.</h3>
            <p>
              The menu database could not be reached, so no results can be shown. Try the{" "}
              <Link href="/menu/">menu page</Link> or refresh in a moment.
            </p>
          </div>
        </div>
      )}

      {!unavailable && showResults && (
        <div className="search-results">
          <div className="search-results-head">
            <h2>
              {results.length} {results.length === 1 ? "result" : "results"}
              {query.trim() ? " for “" + query.trim() + "”" : ""}
            </h2>
            <span>Published menu data</span>
          </div>
          {results.length ? (
            <div className="search-result-grid">
              {results.map((item) => (
                <Link className="search-result-card" href={"/menu/" + item.slug} key={item.slug}>
                  <span>{item.category}</span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  {item.calories != null && (
                    <small>
                      {item.calories} cal
                      {item.protein != null ? " · " + item.protein + "g protein" : ""}
                      {item.sodium != null ? " · " + item.sodium + "mg sodium" : ""}
                    </small>
                  )}
                  <b>VIEW DETAILS →</b>
                </Link>
              ))}
            </div>
          ) : (
            <div className="search-empty">
              <h3>No match for that search.</h3>
              <p>
                Try a broader term such as burger, chicken, BBQ, wrap, hot dog, shake or nutrition. Only
                published items are searchable.
              </p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
