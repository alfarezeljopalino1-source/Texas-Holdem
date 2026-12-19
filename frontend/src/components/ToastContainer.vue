<script setup>
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-vue-next';
import { useToast } from '../composables/useToast';

const { toasts, dismissToast } = useToast();
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack no-print" aria-live="polite" aria-atomic="true">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast-item"
        :class="`toast-item--${toast.type}`"
        role="status"
      >
        <CheckCircle2 v-if="toast.type === 'success'" :size="17" class="toast-item__icon" />
        <AlertCircle v-else-if="toast.type === 'error'" :size="17" class="toast-item__icon" />
        <Info v-else :size="17" class="toast-item__icon" />
        <span class="toast-item__msg">{{ toast.message }}</span>
        <button
          type="button"
          class="toast-item__close"
          aria-label="Tutup notifikasi"
          @click="dismissToast(toast.id)"
        >
          <X :size="14" />
        </button>
      </div>
    </div>
  </Teleport>
</template>
