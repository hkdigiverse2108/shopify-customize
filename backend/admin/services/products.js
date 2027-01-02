import { contentApi } from './content';

export const money = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 ? 2 : 0,
  }).format(paise / 100);
export const photo = (id) => '/api/admin/media/' + id + '/content';
export function productApi(owner, expire) {
  const call = contentApi(owner, expire);
  const prefix = 'admin/products';
  return {
    list: () => call(prefix),
    save: (id, body) => (id ? call(prefix + '/' + id, 'PUT', body) : call(prefix, 'POST', body)),
    remove: (item) => call(prefix + '/' + item._id, 'DELETE', { revision: item.revision }),
    images: () => call('admin/media'),
    upload: async (file) => {
      if (
        file.size > 5 * 1024 * 1024 ||
        !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)
      )
        throw Error('Choose a PNG, JPEG, WebP or GIF up to 5 MiB.');
      const data = new FormData();
      data.append('folder', 'Products');
      data.append(
        'file',
        file,
        file.name.replace(/\.[^.]+$/, '').slice(0, 60) +
          '-' +
          crypto.randomUUID().slice(0, 8) +
          '.' +
          file.type.split('/')[1],
      );
      return call('admin/media', 'POST', data);
    },
  };
}
