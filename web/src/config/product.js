import { FIRMWARE_BUNDLE } from 'virtual:firmware-bundle';

const BASE_NAME = FIRMWARE_BUNDLE.productName || 'hmehkhep-mini';
const FILE_PREFIX = BASE_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// Central product branding configuration (inherits PRODUCT_NAME from firmware/version.py)
export const PRODUCT_CONFIG = {
  name: BASE_NAME,
  title: 'HMEHKHEP',
  tagline: 'macro studio',
  pageTitle: `${BASE_NAME} — Macro Studio`,
  connectTitle: `Connect ${BASE_NAME} via Web Serial`,
  connectedStatus: `${BASE_NAME} Active`,
  defaultExportPrefix: FILE_PREFIX,
};
