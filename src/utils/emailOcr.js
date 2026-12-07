import { createWorker } from 'tesseract.js';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/**
 * Upscales small screenshots and converts them to high-contrast grayscale
 * on an offscreen canvas so Tesseract reads small UI fonts more accurately.
 */
const preprocessImageForOcr = (file) =>
  new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const scale = img.width < 1200 ? 2 : 1;
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.filter = 'grayscale(100%) contrast(140%)';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            resolve(blob || file);
          },
          'image/png'
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });

/**
 * Extracts unique, normalized email addresses from an array of image files
 * completely client-side using Tesseract.js.
 *
 * @param {File[]} files
 * @param {(progress: { current: number, total: number, fileName: string }) => void} onProgress
 * @returns {Promise<string[]>}
 */
export const extractEmailsFromImages = async (files, onProgress) => {
  const imageFiles = Array.from(files || []).filter((f) => f.type?.startsWith('image/'));
  if (imageFiles.length === 0) return [];

  const worker = await createWorker('eng');
  const uniqueEmails = new Set();

  try {
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      onProgress?.({ current: i + 1, total: imageFiles.length, fileName: file.name || `Image ${i + 1}` });

      const preparedImage = await preprocessImageForOcr(file);
      const { data } = await worker.recognize(preparedImage);
      const matches = (data?.text || '').match(EMAIL_REGEX) || [];

      for (const rawEmail of matches) {
        const cleaned = rawEmail.trim().toLowerCase().replace(/[.,;:!?)]+$/, '');
        if (cleaned) uniqueEmails.add(cleaned);
      }
    }
  } finally {
    await worker.terminate();
  }

  return Array.from(uniqueEmails);
};

/**
 * Formats extracted emails as `email, email, , ,` (firstName = email; lastName, company, tags empty).
 */
export const formatEmailsForBulkImport = (emails) =>
  emails.map((email) => `${email}, ${email}, , ,`).join('\n');
