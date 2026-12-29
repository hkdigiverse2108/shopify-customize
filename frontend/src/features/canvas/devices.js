export const devices = [
  { name: 'Desktop', size: 'xxl', width: 1399.98 },
  { name: 'Laptop', size: 'xl', width: 1199.98 },
  { name: 'Landscape', size: 'lg', width: 991.98 },
  { name: 'Tablet', size: 'md', width: 767.98 },
  { name: 'Mobile', size: 'sm', width: 575.98 }
];

export function viewportSize(box, device, step) {
  const scale = step ? step / 10 : Math.min(1, box.width / (device?.width || box.width));
  const width = device?.width || box.width / scale;
  const height = Math.floor(box.height / scale);
  return { width, height, scale, percent: Math.round(scale * 100) };
}
