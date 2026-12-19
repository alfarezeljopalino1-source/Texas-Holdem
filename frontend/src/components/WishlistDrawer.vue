<script setup>
import { computed } from 'vue';
import { X, Trash2, ArrowRight, Bookmark } from 'lucide-vue-next';
import { useWishlist } from '../composables/useWishlist';
import { formatRupiah, onImgError } from '../utils/format';
import { useI18n } from '../composables/useI18n';

const { items, drawerOpen, closeDrawer, removeWishlist, clearWishlist } = useWishlist();
const { t, isEn, localizeVibe, localizeBestTime, localizeDestination } = useI18n();
const localizedItems = computed(() => items.value.map((item) => localizeDestination(item)));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="drawerOpen"
      class="drawer-backdrop no-print"
      role="dialog"
      aria-modal="true"
      :aria-label="t('wishlist.title')"
      @click.self="closeDrawer"
    >
      <aside class="drawer-panel">
        <div class="drawer-panel__head">
          <div>
            <h3 style="font-size: 1.35rem;">
              {{ t('wishlist.title') }} ({{ items.length }})
            </h3>
          </div>
          <button
            type="button"
            class="nav-icon-btn"
            :aria-label="isEn ? 'Close drawer' : 'Tutup drawer'"
            @click="closeDrawer"
          >
            <X :size="18" />
          </button>
        </div>

        <div class="drawer-panel__body">
          <div
            v-if="items.length === 0"
            style="text-align: center; padding: 3rem 1rem; color: var(--ink-muted);"
          >
            <Bookmark :size="36" style="margin-inline: auto; opacity: 0.4;" />
            <p style="margin-top: 0.9rem; font-weight: 600; color: var(--ink-slate);">
              {{ t('wishlist.emptyTitle') }}
            </p>
            <p style="font-size: 0.88rem; margin-top: 0.35rem;">
              {{ t('wishlist.emptyDesc') }}
            </p>
          </div>

          <div v-for="item in localizedItems" :key="item.id" class="drawer-item">
            <img :src="item.gambar" :alt="item.nama" class="drawer-item__img" @error="onImgError($event, '/assets/images/wisata-keraton.jpg')" />
            <div style="min-width: 0;">
              <div class="mono" style="font-size: 0.68rem; color: var(--accent-terracotta);">
                {{ item.kabupaten }} · {{ localizeBestTime(item.jamTerbaik) }}
              </div>
              <RouterLink
                :to="`/destinasi/${item.id}`"
                style="font-weight: 700; font-size: 0.92rem; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                @click="closeDrawer"
              >
                {{ item.nama }}
              </RouterLink>
              <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted);">
                {{ formatRupiah(item.hargaTiket, isEn) }} · {{ localizeVibe(item.vibe) }}
              </div>
            </div>

            <button
              type="button"
              class="btn btn--outline btn--sm"
              style="padding: 0.42rem;"
              :aria-label="isEn ? 'Remove from wishlist' : 'Hapus dari wishlist'"
              @click="removeWishlist(item.id)"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>

        <div class="drawer-panel__foot">
          <button
            v-if="items.length > 0"
            type="button"
            class="btn btn--outline btn--sm"
            @click="clearWishlist"
          >
            {{ t('wishlist.clearBtn') }}
          </button>
          <RouterLink
            to="/paket"
            class="btn btn--primary btn--sm"
            style="flex: 1;"
            @click="closeDrawer"
          >
            {{ t('wishlist.packagesBtn') }}
            <ArrowRight :size="15" />
          </RouterLink>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
