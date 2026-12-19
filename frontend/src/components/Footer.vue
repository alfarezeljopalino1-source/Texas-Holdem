<script setup>
import { MessageCircle, Phone, Mail } from 'lucide-vue-next';
import { useI18n } from '../composables/useI18n';
import { useAuth } from '../composables/useAuth';
import WaveDivider from './WaveDivider.vue';

const { t } = useI18n();
const { isAuthenticated, dashboardPath } = useAuth();
</script>

<template>
  <footer class="site-footer no-print">
    <WaveDivider top-bg="var(--bg-ivory)" bottom-bg="var(--bg-slate)" :dark-bottom="true" label="YOGYAKARTA" />
    <div class="container site-footer__inner">
      <div class="footer-grid">
        <!-- Column 1: Brand, Hospitality Summary & Yogyakarta Address (No Social Media) -->
        <div class="footer-col">
          <div class="brand">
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

        <!-- Column 2: Contact Info with Icons -->
        <div class="footer-col">
          <h4>{{ t('footer.contactHeading') }}</h4>
          <ul class="footer-contact-list">
            <li>
              <a
                href="https://wa.me/6281392001001"
                target="_blank"
                rel="noopener noreferrer"
                class="footer-contact-item"
              >
                <MessageCircle :size="18" class="footer-contact-item__icon" />
                <div>
                  <strong>{{ t('footer.whatsappLabel') }}</strong>
                  <span class="mono">0813-9200-1001</span>
                </div>
              </a>
            </li>
            <li>
              <a href="tel:+6281392001001" class="footer-contact-item">
                <Phone :size="18" class="footer-contact-item__icon" />
                <div>
                  <strong>{{ t('footer.phoneLabel') }}</strong>
                  <span class="mono">0813-9200-1001</span>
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

        <!-- Column 3: Services -->
        <div class="footer-col">
          <h4>{{ t('footer.servicesHeading') }}</h4>
          <ul class="footer-links">
            <li><RouterLink to="/#paket-wisata">{{ t('footer.srv1') }}</RouterLink></li>
            <li><RouterLink to="/#paket-wisata">{{ t('footer.srv2') }}</RouterLink></li>
            <li><RouterLink to="/paket">{{ t('footer.srv3') }}</RouterLink></li>
            <li><RouterLink to="/beranda?tab=umkm">{{ t('footer.srv4') }}</RouterLink></li>
            <li><RouterLink to="/daftar-mitra">{{ t('footer.srv5') }}</RouterLink></li>
          </ul>
        </div>

        <!-- Column 4: Navigation -->
        <div class="footer-col">
          <h4>{{ t('footer.navHeading') }}</h4>
          <ul class="footer-links">
            <li><RouterLink to="/">{{ t('nav.home') }}</RouterLink></li>
            <li><RouterLink to="/beranda">{{ t('nav.explore') }}</RouterLink></li>
            <li><RouterLink to="/paket">{{ t('nav.packages') }}</RouterLink></li>
            <li><RouterLink to="/daftar-mitra">{{ t('nav.partner') }}</RouterLink></li>
            <li>
              <RouterLink :to="isAuthenticated ? dashboardPath : '/login'">
                {{ isAuthenticated ? t('nav.passport') : t('nav.partnerPortal') }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>{{ t('footer.copyright') }}</span>
      </div>
    </div>
  </footer>
</template>
