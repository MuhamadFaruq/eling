/**
 * Runtime feature flags:
 * - Fail-closed by default: demo buttons & role switcher are disabled unless `VITE_DEMO_MODE=true`.
 */
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
