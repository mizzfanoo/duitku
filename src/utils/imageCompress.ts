export function compressImageToDataUrl(
  file: File,
  options: { maxDim?: number; maxChars?: number; squareCrop?: boolean } = {}
): Promise<string> {
  const { maxDim = 900, maxChars = 175000, squareCrop = false } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar.'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Fail gambar kosong.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawUrl.slice(0, maxChars));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl.slice(0, maxChars));
          return;
        }

        if (squareCrop) {
          const side = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - side) / 2);
          const sy = Math.floor((img.height - side) / 2);
          const targetSide = Math.min(maxDim, side);
          canvas.width = targetSide;
          canvas.height = targetSide;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSide, targetSide);
        } else {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }

        let quality = 0.8;
        let compressed = canvas.toDataURL('image/jpeg', quality);
        while (compressed.length > maxChars && quality > 0.25) {
          quality -= 0.12;
          compressed = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(compressed);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
