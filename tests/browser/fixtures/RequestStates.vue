<script setup lang="ts">
import { computed, onScopeDispose, ref } from "vue";
import { skList } from "../../../src/index.js";
import { fetchStories, skeletonData, type Story } from "./skeleton.data.js";

const items = ref<Story[]>([]);
const loading = ref(true);
const error = ref(false);
let owner: AbortController | undefined;
async function reload() {
  owner?.abort();
  const controller = owner = new AbortController();
  loading.value = true;
  error.value = false;
  try {
    const result = await fetchStories(controller.signal);
    if (!controller.signal.aborted) items.value = result;
  } catch {
    if (!controller.signal.aborted) error.value = true;
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}
onScopeDispose(() => owner?.abort());
void reload();
const rows = computed(() => skList(items.value, loading.value, skeletonData.stories));
</script>

<template>
  <main>
    <h1 id="heading">Latest stories</h1>
    <p id="description">Stories from the feed.</p>
    <input id="search" aria-label="Search stories">
    <section id="stories" :aria-busy="loading">
      <button id="reload" :disabled="loading" @click="reload">Reload stories</button>
      <p v-if="!loading && error" id="error" role="alert">Stories could not be loaded.</p>
      <p v-else-if="!loading && items.length === 0" id="empty">No stories found.</p>
      <template v-else>
        <article v-for="row in rows" :key="row.key" :data-row-key="row.key">
          <h2 class="title" data-sk="text" :data-sk-loading="row.placeholder">
            <a v-if="!row.placeholder" :href="`/story/${row.value.id}`">{{ row.value.title }}</a>
          </h2>
          <span class="label">Points:</span>{{ ' ' }}
          <span class="points" data-sk="text" :data-sk-loading="row.placeholder"
            data-sk-inline="true" style="--sk-inline-width: 4ch">{{ row.placeholder ? '' : row.value.points }}</span>
        </article>
      </template>
    </section>
  </main>
</template>
