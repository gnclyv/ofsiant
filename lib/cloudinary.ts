const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

// Şəkil BİRBAŞA brauzerdən Cloudinary-ə yüklənir (unsigned preset ilə) —
// server heç vaxt şəkil faylını görmür, funksiya müddəti/trafiki minimal qalır.
export function uploadToCloudinary(file: File, onProgress?: (pct: number) => void): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    return Promise.reject(new Error('Cloudinary konfiqurasiyası tapılmadı (.env dəyişənlərini yoxlayın).'));
  }
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        resolve(data.secure_url as string);
      } else {
        reject(new Error('Şəkil yüklənmədi.'));
      }
    };
    xhr.onerror = () => reject(new Error('Şəbəkə xətası.'));
    xhr.send(form);
  });
}
