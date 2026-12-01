import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { skList } from "../../../src/index.js";
import type { SkeletonStyle } from "../../../src/react.js";
import { fetchStories, skeletonData, type Story } from "./skeleton.data.js";

function App() {
  const [items, setItems] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [request, setRequest] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void fetchStories(controller.signal).then(result => {
      if (!controller.signal.aborted) setItems(result);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [request]);
  const rows = skList(items, loading, skeletonData.stories);
  return <main>
    <h1 id="heading">Latest stories</h1>
    <p id="description">Stories from the feed.</p>
    <input id="search" aria-label="Search stories" />
    <section id="stories" aria-busy={loading}>
      <button id="reload" disabled={loading} onClick={() => setRequest(value => value + 1)}>Reload stories</button>
      {!loading && error ? <p id="error" role="alert">Stories could not be loaded.</p>
        : !loading && items.length === 0 ? <p id="empty">No stories found.</p>
        : rows.map(row => <article key={row.key} data-row-key={row.key}>
          <h2 className="title" data-sk="text" data-sk-loading={row.placeholder}>
            {row.placeholder ? null : <a href={`/story/${row.value.id}`}>{row.value.title}</a>}
          </h2>
          <span className="label">Points:</span>{" "}
          <span className="points" data-sk="text" data-sk-loading={row.placeholder}
            data-sk-inline="true" style={{ "--sk-inline-width": "4ch" } as SkeletonStyle}>
            {row.placeholder ? null : row.value.points}
          </span>
        </article>)}
    </section>
  </main>;
}

createRoot(document.getElementById("app")!).render(<App />);
