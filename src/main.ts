import { mount } from 'svelte';
import App from './App.svelte';

const appElement = document.getElementById('app');
if (!appElement) {
  throw new Error('index.html has no element with id "app"');
}
mount(App, { target: appElement });
