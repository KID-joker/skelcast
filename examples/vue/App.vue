<script setup lang="ts">
import { computed, onUnmounted, ref, watch, watchEffect } from "vue";
import { skList } from "../../src/index.js";
import { SkeletonImage } from "../../src/vue.js";
import { skeletonData } from "../shared/skeleton.data.js";
import type { Product } from "../shared/types.js";
import { setSkeletonPreview } from "../../src/preview.js";
import { fetchProducts, fetchTrend } from "../shared/api.js";

const products = ref<Product[]>([]);
const trend = ref<number[]>([]);
const listLoading = ref(true);
const trendLoading = ref(true);
const listRequest = ref(0);
const trendRequest = ref(0);
const overlay = ref(false);
const opacity = ref(0.45);
const development = import.meta.env.DEV;

watch(listRequest, (_value, _previous, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => { controller.abort(); });
  listLoading.value = true;
  void fetchProducts(controller.signal).then((data) => {
    products.value = data;
    listLoading.value = false;
  }).catch(() => { /* Demonstration requests only reject on cleanup. */ });
}, { immediate: true });

watch(trendRequest, (_value, _previous, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => { controller.abort(); });
  trendLoading.value = true;
  void fetchTrend(controller.signal).then((data) => {
    trend.value = data;
    trendLoading.value = false;
  }).catch(() => { /* Demonstration requests only reject on cleanup. */ });
}, { immediate: true });

watchEffect(() => {
  if (development) setSkeletonPreview(overlay.value, { opacity: opacity.value });
});
onUnmounted(() => { if (development) setSkeletonPreview(false); });

const rows = computed(() => skList(products.value, listLoading.value, skeletonData.products));
</script>

<template>
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="/">skelcast<span>Built around your content</span></a>
      <nav class="framework-nav" aria-label="Framework">
        <a href="/react/">React</a><a href="/vue/" aria-current="page">Vue</a>
      </nav>
    </header>
    <div class="hero">
      <p class="eyebrow">FIELD NOTES / VUE EXAMPLE</p>
      <h1>Make room for what comes next.</h1>
      <p class="lede">Keep your columns, spacing, and proportions while each module loads independently. Enable the overlay to compare skeletons with real content.</p>
    </div>

    <div class="toolbar">
      <button :disabled="listLoading" @click="listLoading = true; listRequest++">Reload list</button>
      <button :disabled="trendLoading" @click="trendLoading = true; trendRequest++">Reload chart</button>
      <button :disabled="!development" :aria-pressed="overlay" @click="overlay = !overlay">Overlay preview</button>
      <label class="opacity-control">Opacity
        <input v-model.number="opacity" aria-label="Skeleton opacity" type="range" min="0.1" max="0.9" step="0.05" />
        <output>{{ Math.round(opacity * 100) }}%</output>
      </label>
    </div>

    <section data-sk-scope="products" :aria-busy="listLoading">
      <div class="section-heading"><h2>Nature & everyday life</h2><span class="status">{{ listLoading ? 'Loading list' : '6 stories' }}</span></div>
      <div class="product-grid">
        <article v-for="row in rows" :key="row.key" class="product-card">
          <SkeletonImage class="product-cover" :src="row.value.cover" :alt="row.value.title" :module-loading="row.placeholder" />
          <div class="card-copy">
            <h3 data-sk="text" :data-sk-loading="row.placeholder" data-sk-width="medium">{{ row.placeholder ? '' : row.value.title }}</h3>
            <p data-sk="text" :data-sk-loading="row.placeholder" data-sk-lines="3">{{ row.placeholder ? '' : row.value.description }}</p>
            <div class="card-meta">
              <span data-sk="text" :data-sk-loading="row.placeholder" data-sk-inline="true">{{ row.placeholder ? '' : row.value.author.name }}</span>
              <span>FIELD NOTES</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section class="trend-panel" data-sk-scope="trend" :aria-busy="trendLoading">
      <div class="section-heading"><h2>Weekly reading trend</h2><span class="status">{{ trendLoading ? 'Loading independently' : 'Up to date' }}</span></div>
      <div class="trend-frame" data-sk="block" :data-sk-loading="trendLoading">
        <div v-if="!trendLoading" class="trend-bars" role="img" aria-label="Reading activity increases throughout the week">
          <div v-for="(height, index) in trend" :key="index" class="trend-bar" :style="{ height: `${height}%` }" />
        </div>
      </div>
    </section>
    <p class="footnote">Mock requests take 900 ms and 1300 ms. Missing and failed images use static fallback blocks. Overlays cover ready content without changing list data or request states.</p>
  </main>
</template>
