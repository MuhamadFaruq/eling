import { NavItemKey } from '../types';

export function navigateTo(nav: NavItemKey) {
  window.dispatchEvent(new CustomEvent('elingway:navigate', { detail: nav }));
}
