import { settings } from '../common/index.js';
import { connectStorage } from '../database/index.js';

export async function initApp() {
  const config = settings();
  await connectStorage(config);
  return config;
}
