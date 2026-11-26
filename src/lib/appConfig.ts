/**
 * Runtime feature flags:
 * - Local development defaults to IS_DEMO_MODE = true (demo buttons & role switcher stay visible).
 * - Production builds (`VITE_DEMO_MODE=false` in Docker) disable demo credentials & role switcher.
 */
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false';
