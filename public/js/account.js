// Used by both the login page and the register page.
import { $, api, handleForm, setupPage } from './common.js';

setupPage();

const form = $('form');

// Only follow "next" to a page on this site, so a crafted link cannot send people elsewhere.
const next = new URLSearchParams(location.search).get('next') ?? '';
const target = new URL(next || '/', location.origin);
const destination = target.origin === location.origin ? target.pathname + target.search : '/';

if (next) $('#switch').search = `?next=${encodeURIComponent(destination)}`;

handleForm(form, async (values) => {
  await api(form.dataset.api, { method: 'POST', body: values });
  location.replace(destination);
});
