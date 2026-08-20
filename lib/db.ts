import { neon } from '@neondatabase/serverless';

// @neondatabase/serverless-in HTTP (fetch əsaslı) rejimindən istifadə edirik.
// Bu, adi TCP pool sürücüsündən fərqli olaraq hər sorğunu tək bir HTTP call kimi
// göndərir — serverless funksiyada "cold start" və bağlantı saxlama xərci olmur,
// nəticədə Vercel funksiya müddəti və Neon compute istifadəsi (token/kredit) minimal olur.
if (!process.env.DATABASE_URL) {
  // Build zamanı (env yoxdursa) partlamasın deyə xəbərdarlıqla keçirik;
  // real sorğu zamanı DATABASE_URL yoxdursa aydın xəta veriləcək.
  console.warn('DATABASE_URL təyin olunmayıb — .env.local faylını yoxlayın.');
}

export const sql = neon(process.env.DATABASE_URL || '');
