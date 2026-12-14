<script setup>
import { X, Trash2, ArrowRight, Bookmark } from 'lucide-vue-next';
import { useWishlist } from '../composables/useWishlist';
import { formatRupiah } from '../utils/format';

const { items, drawerOpen, closeDrawer, removeWishlist, clearWishlist } = useWishlist();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="drawerOpen"
      class="drawer-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Destinasi Tersimpan"
      @click.self="closeDrawer"
    >
      <aside class="drawer-panel">
        <div class="drawer-panel__head">
          <div>
            <span class="eyebrow">WISHLIST PERJALANAN</span>
            <h3 style="font-size: 1.35rem; margin-top: 0.2rem;">
              Destinasi Tersimpan ({{ items.length }})
            </h3>
          </div>
          <button type="button" class="nav-icon-btn" aria-label="Tutup drawer" @click="closeDrawer">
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
              Belum ada destinasi tersimpan
            </p>
            <p style="font-size: 0.88rem; margin-top: 0.35rem;">
              Tekan ikon simpan pada kartu destinasi mana pun untuk menyusun daftar kunjungan Anda.
            </p>
          </div>

          <div v-for="item in items" :key="item.id" class="drawer-item">
            <img :src="item.gambar" :alt="item.nama" class="drawer-item__img" />
            <div style="min-width: 0;">
              <div class="mono" style="font-size: 0.68rem; color: var(--accent-terracotta);">
                {{ item.kabupaten }} · {{ item.jamTerbaik }}
              </div>
              <RouterLink
                :to="`/destinasi/${item.id}`"
                style="font-weight: 700; font-size: 0.92rem; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                @click="closeDrawer"
              >
                {{ item.nama }}
              </RouterLink>
              <div class="mono" style="font-size: 0.78rem; color: var(--ink-muted);">
                {{ formatRupiah(item.hargaTiket) }} · {{ item.vibe }}
              </div>
            </div>

            <button
              type="button"
              class="btn btn--outline btn--sm"
              style="padding: 0.42rem;"
              aria-label="Hapus dari wishlist"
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
            Kosongkan
          </button>
          <RouterLink
            to="/paket"
            class="btn btn--primary btn--sm"
            style="flex: 1;"
            @click="closeDrawer"
          >
            Lihat Paket Koridor
            <ArrowRight :size="15" />
          </RouterLink>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
