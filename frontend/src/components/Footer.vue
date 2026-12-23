<script setup>
import { computed } from 'vue';
import { MessageCircle, Phone, Mail } from 'lucide-vue-next';
import { useI18n } from '../composables/useI18n';
import { useAuth } from '../composables/useAuth';
import WaveDivider from './WaveDivider.vue';

const { t } = useI18n();
const { isAuthenticated, isAdmin, isMitra, dashboardPath } = useAuth();

const accountLabel = computed(() => {
  if (!isAuthenticated.value) return t('nav.loginPortal');
  if (isAdmin.value) return t('nav.adminConsole');
  if (isMitra.value) return t('nav.partnerHub');
  return t('nav.passport');
});
</script>

<template>
  <footer class="site-footer no-print">
    <WaveDivider top-bg="var(--bg-ivory)" bottom-bg="var(--bg-slate)" :dark-bottom="true" label="YOGYAKARTA" />
    <div class="container site-footer__inner">
      <div class="footer-grid">
        <div class="footer-col">
          <div class="brand brand--static">
            <img src="/assets/images/logo.svg" alt="Texas Holdem Tour" class="brand__logo" />
            <div class="brand__text">
              <span class="brand__name">Texas Holdem Tour</span>
              <span class="brand__sub">{{ t('nav.brandSub') }}</span>
            </div>
          </div>

          <p class="footer-lead">
            {{ t('footer.tagline') }}
          </p>

          <div class="footer-address-block">
            <strong>{{ t('footer.addressTitle') }}</strong>
            <p>{{ t('footer.addressLines') }}</p>
          </div>
        </div>

        <div class="footer-col">
          <h4>{{ t('footer.contactHeading') }}</h4>
          <ul class="footer-contact-list">
            <li>
              <a
                href="https://wa.me/6285382191181"
                target="_blank"
                rel="noopener noreferrer"
                class="footer-contact-item"
              >
                <MessageCircle :size="18" class="footer-contact-item__icon" />
                <div>
                  <strong>{{ t('footer.whatsappLabel') }}</strong>
                  <span class="mono">0853-8219-1181</span>
                </div>
              </a>
            </li>
            <li>
              <a href="tel:+6285382191181" class="footer-contact-item">
                <Phone :size="18" class="footer-contact-item__icon" />
                <div>
                  <strong>{{ t('footer.phoneLabel') }}</strong>
                  <span class="mono">0853-8219-1181</span>
                </div>
              </a>
            </li>
            <li>
              <a href="mailto:halo@texasholdem.id" class="footer-contact-item">
                <Mail :size="18" class="footer-contact-item__icon" />
                <div>
                  <strong>{{ t('footer.emailLabel') }}</strong>
                  <span>halo@texasholdem.id</span>
                </div>
              </a>
            </li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>{{ t('footer.servicesHeading') }}</h4>
          <ul class="footer-links">
            <li><span>{{ t('footer.srv1') }}</span></li>
            <li><span>{{ t('footer.srv2') }}</span></li>
            <li><span>{{ t('footer.srv3') }}</span></li>
            <li><span>{{ t('footer.srv4') }}</span></li>
            <li><span>{{ t('footer.srv5') }}</span></li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>{{ t('footer.navHeading') }}</h4>
          <ul class="footer-links">
            <li v-if="!isAuthenticated || isAdmin || isMitra"><RouterLink to="/">{{ t('nav.home') }}</RouterLink></li>
            <li><RouterLink to="/beranda">{{ t('nav.explore') }}</RouterLink></li>
            <li><RouterLink to="/paket">{{ t('nav.packages') }}</RouterLink></li>
            <li><RouterLink to="/daftar-mitra">{{ t('nav.partner') }}</RouterLink></li>
            <li>
              <RouterLink :to="isAuthenticated ? dashboardPath : '/login'">
                {{ accountLabel }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>{{ t('footer.copyright') }}</span>
        <span>{{ t('footer.attribution') }}</span>
      </div>
    </div>
  </footer>
</template>
