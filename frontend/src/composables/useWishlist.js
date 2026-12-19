import { ref, computed } from 'vue';
import { useToast } from './useToast';
import { useI18n } from './useI18n';

const STORAGE_KEY = 'th_wishlist_v1';

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const items = ref(loadInitial());
const drawerOpen = ref(false);

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));
  } catch {
    // ignore storage quota error
  }
}

export function useWishlist() {
  const { showToast } = useToast();
  const { isEn } = useI18n();
  const count = computed(() => items.value.length);

  function isSaved(id) {
    return items.value.some((item) => item.id === id);
  }

  function toggleWishlist(dest) {
    if (!dest?.id) return;
    const idx = items.value.findIndex((i) => i.id === dest.id);
    if (idx >= 0) {
      items.value.splice(idx, 1);
      showToast(
        isEn.value
          ? `${dest.nama || 'Destination'} removed from saved places.`
          : `${dest.nama || 'Destinasi'} dihapus dari daftar simpan.`,
        'info'
      );
    } else {
      items.value.unshift({
        id: dest.id,
        nama: dest.nama,
        kabupaten: dest.kabupaten || dest.wilayah || 'Yogyakarta',
        koridor: dest.koridor || '',
        vibe: dest.vibe || 'Budaya',
        jamTerbaik: dest.jamTerbaik || 'Pagi/Sunrise',
        hargaTiket: Number(dest.hargaTiket || 0),
        gambar: dest.gambar || '/assets/images/wisata-keraton.jpg'
      });
      showToast(
        isEn.value
          ? `${dest.nama || 'Destination'} saved to wishlist.`
          : `${dest.nama || 'Destinasi'} disimpan ke wishlist.`
      );
    }
    persist();
  }

  function removeWishlist(id) {
    items.value = items.value.filter((i) => i.id !== id);
    persist();
    showToast(isEn.value ? 'Removed from saved places.' : 'Item dihapus dari daftar simpan.', 'info');
  }

  function clearWishlist() {
    items.value = [];
    persist();
    showToast(isEn.value ? 'Saved places cleared.' : 'Daftar simpan dikosongkan.', 'info');
  }

  function openDrawer() {
    drawerOpen.value = true;
  }

  function closeDrawer() {
    drawerOpen.value = false;
  }

  return {
    items,
    count,
    drawerOpen,
    isSaved,
    toggleWishlist,
    removeWishlist,
    clearWishlist,
    openDrawer,
    closeDrawer
  };
}
