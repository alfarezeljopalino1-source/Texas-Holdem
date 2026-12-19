import { ref } from 'vue';

const toasts = ref([]);
let seq = 1;

export function useToast() {
  function dismissToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function showToast(message, type = 'success', duration = 3400) {
    const id = seq++;
    toasts.value.push({ id, message, type });
    if (duration > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => dismissToast(id), duration);
    }
    return id;
  }

  return {
    toasts,
    showToast,
    dismissToast
  };
}
