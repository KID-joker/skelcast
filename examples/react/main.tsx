import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { skList } from "../../src/index.js";
import { SkeletonImage } from "../../src/react.js";
import { skeletonData } from "../shared/skeleton.data.js";
import type { Product } from "../shared/types.js";
import { setSkeletonPreview } from "../../src/preview.js";
import { fetchProducts, fetchTrend } from "../shared/api.js";
import "../shared/demo.css";

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [trend, setTrend] = useState<number[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(true);
  const [listRequest, setListRequest] = useState(0);
  const [trendRequest, setTrendRequest] = useState(0);
  const [overlay, setOverlay] = useState(false);
  const [opacity, setOpacity] = useState(0.45);

  useEffect(() => {
    const controller = new AbortController();
    setListLoading(true);
    void fetchProducts(controller.signal).then((data) => {
      setProducts(data);
      setListLoading(false);
    }).catch(() => { /* Demonstration requests only reject on cleanup. */ });
    return () => { controller.abort(); };
  }, [listRequest]);

  useEffect(() => {
    const controller = new AbortController();
    setTrendLoading(true);
    void fetchTrend(controller.signal).then((data) => {
      setTrend(data);
      setTrendLoading(false);
    }).catch(() => { /* Demonstration requests only reject on cleanup. */ });
    return () => { controller.abort(); };
  }, [trendRequest]);

  useEffect(() => {
    if (import.meta.env.DEV) setSkeletonPreview(overlay, { opacity });
  }, [overlay, opacity]);
  useEffect(() => () => {
    if (import.meta.env.DEV) setSkeletonPreview(false);
  }, []);

  const rows = skList(products, listLoading, skeletonData.products);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/">skelcast<span>Built around your content</span></a>
        <nav className="framework-nav" aria-label="Framework">
          <a href="/react/" aria-current="page">React</a><a href="/vue/">Vue</a>
        </nav>
      </header>
      <div className="hero">
        <p className="eyebrow">FIELD NOTES / REACT EXAMPLE</p>
        <h1>Make room for what comes next.</h1>
        <p className="lede">Keep your columns, spacing, and proportions while each module loads independently. Enable the overlay to compare skeletons with real content.</p>
      </div>

      <div className="toolbar">
        <button disabled={listLoading} onClick={() => { setListLoading(true); setListRequest((n) => n + 1); }}>Reload list</button>
        <button disabled={trendLoading} onClick={() => { setTrendLoading(true); setTrendRequest((n) => n + 1); }}>Reload chart</button>
        <button disabled={!import.meta.env.DEV} aria-pressed={overlay} onClick={() => { setOverlay((value) => !value); }}>Overlay preview</button>
        <label className="opacity-control">Opacity
          <input aria-label="Skeleton opacity" type="range" min="0.1" max="0.9" step="0.05" value={opacity} onChange={(event) => { setOpacity(Number(event.target.value)); }} />
          <output>{Math.round(opacity * 100)}%</output>
        </label>
      </div>

      <section data-sk-scope="products" aria-busy={listLoading}>
        <div className="section-heading"><h2>Nature & everyday life</h2><span className="status">{listLoading ? "Loading list" : "6 stories"}</span></div>
        <div className="product-grid">
          {rows.map(({ key, value, placeholder }) => (
            <article className="product-card" key={key}>
              <SkeletonImage className="product-cover" src={value.cover} alt={value.title} moduleLoading={placeholder} />
              <div className="card-copy">
                <h3 data-sk="text" data-sk-loading={placeholder} data-sk-width="medium">{placeholder ? null : value.title}</h3>
                <p data-sk="text" data-sk-loading={placeholder} data-sk-lines="3">{placeholder ? null : value.description}</p>
                <div className="card-meta">
                  <span data-sk="text" data-sk-loading={placeholder} data-sk-inline="true">{placeholder ? null : value.author.name}</span>
                  <span>FIELD NOTES</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="trend-panel" data-sk-scope="trend" aria-busy={trendLoading}>
        <div className="section-heading"><h2>Weekly reading trend</h2><span className="status">{trendLoading ? "Loading independently" : "Up to date"}</span></div>
        <div className="trend-frame" data-sk="block" data-sk-loading={trendLoading}>
          {!trendLoading && <div className="trend-bars" role="img" aria-label="Reading activity increases throughout the week">
            {trend.map((height, index) => <div key={index} className="trend-bar" style={{ height: `${height}%` }} />)}
          </div>}
        </div>
      </section>
      <p className="footnote">Mock requests take 900 ms and 1300 ms. Missing and failed images use static fallback blocks. Overlays cover ready content without changing list data or request states.</p>
    </main>
  );
}

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
