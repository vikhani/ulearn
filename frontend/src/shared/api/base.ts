const configured = import.meta.env.VITE_API_BASE_URL ?? ''

/** API origin used by the browser; empty means same-origin. */
export const API_BASE_URL = configured.replace(/\/+$/, '')
