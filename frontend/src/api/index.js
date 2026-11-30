/*
 * Único punto por donde la interfaz pide datos. Hoy apunta al backend temporal.
 * Cuando feat/Backend exponga endpoints, se cambia cada función por un fetch a API_URL
 * (ver src/api.js) sin tocar las pantallas.
 */
export * from './mock.js'
