import packageJson from '../../../package.json';

export const APP_VERSION: string = packageJson.version;
export const APP_NAME: string = packageJson.productName || packageJson.name || 'Devventory';
export const APP_ID: string = packageJson.build?.appId || 'com.devventory.app';
export const APP_DESCRIPTION: string = packageJson.description || 'Devventory - Your development workspace';
