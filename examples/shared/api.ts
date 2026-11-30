import { products, trend } from "./data.js";

/** A local, abortable stand-in for request hooks; no account or network dependency. */
function respond<T>(value: T, signal: AbortSignal, delay: number): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return; }
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve(value);
    }, delay);
    signal.addEventListener("abort", abort, { once: true });
  });
}

export const fetchProducts = (signal: AbortSignal) => respond(products, signal, 900);
export const fetchTrend = (signal: AbortSignal) => respond(trend, signal, 1300);
