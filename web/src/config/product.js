import { FIRMWARE_BUNDLE } from 'virtual:firmware-bundle';

const BASE_NAME = FIRMWARE_BUNDLE.productName || 'hmehkhep-mini';
const FILE_PREFIX = BASE_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// Central product branding configuration (inherits PRODUCT_NAME from firmware/version.py)
export const PRODUCT_CONFIG = {
  name: BASE_NAME,
  badge: `RP2040 // ${BASE_NAME.toUpperCase()}`,
  title: BASE_NAME,
  subtitle: `${BASE_NAME} Studio & Serial Control`,
  pageTitle: `${BASE_NAME} — Studio & RGB Configurator`,
  connectTitle: `Connect ${BASE_NAME} via Web Serial`,
  connectedStatus: `${BASE_NAME} Active`,
  defaultExportPrefix: FILE_PREFIX,
};
