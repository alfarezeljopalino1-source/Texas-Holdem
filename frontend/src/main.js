import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { revealDirective } from './directives/reveal';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/responsive.css';
import './styles/print.css';

const app = createApp(App);
app.use(router);
app.directive('reveal', revealDirective);
app.mount('#app');
