import { ref, computed } from 'vue';
import { apiRequest } from '../services/api';

const STORAGE_KEY = 'th_guest_tickets_v1';

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const tickets = ref(loadInitial());
const drawerOpen = ref(false);
const activePass = ref(null);

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets.value.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

export function useGuestTickets() {
  const count = computed(() => tickets.value.length);

  function recordBooking(booking) {
    if (!booking?.bookingId) return;
    const filtered = tickets.value.filter((item) => item.bookingId !== booking.bookingId);
    tickets.value = [booking, ...filtered].slice(0, 20);
    persist();
  }

  function removeTicket(bookingId) {
    tickets.value = tickets.value.filter((item) => item.bookingId !== bookingId);
    if (activePass.value?.bookingId === bookingId) {
      activePass.value = null;
    }
    persist();
  }

  async function lookupBookingByCode(code) {
    const res = await apiRequest(`/api/bookings/track?code=${encodeURIComponent(String(code || '').trim())}`);
    if (res?.data) {
      recordBooking(res.data);
      activePass.value = res.data;
    }
    return res?.data || null;
  }

  function openDrawer(selected = null) {
    activePass.value = selected;
    drawerOpen.value = true;
  }

  function closeDrawer() {
    drawerOpen.value = false;
  }

  return {
    tickets,
    count,
    drawerOpen,
    activePass,
    recordBooking,
    removeTicket,
    lookupBookingByCode,
    openDrawer,
    closeDrawer
  };
}
