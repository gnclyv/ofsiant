# Zal Lenti

Ofisiantlar üçün komanda lenti: **əsl hesablar** (istifadəçi adı + şifrə — Instagram/Facebook kimi, heç kim başqasının adı ilə girə bilməz), post (mətn/şəkil), bəyənmə, şərh, şəxsi profil, izləmə (follow/follow-request), mavi tik (admin verə bilər). Next.js 14 + Neon Postgres + Cloudinary + Vercel üçün hazırlanıb.

## Texniki qərarlar (niyə belə edildi)

- **Əsl autentifikasiya**: qeydiyyat/giriş `bcryptjs` ilə hash olunmuş şifrə tələb edir. Sessiya `httpOnly` cookie-də saxlanılan imzalı JWT-dir (`jose`, Web Crypto əsaslı — edge runtime-da işləyir). Client JS bu cookie-ni oxuya bilmir (XSS-dən qoruma) — kim olduğunu bilmək üçün server `/api/auth/me`-yə sorğu göndərir.
- **Bütün "kimlik" server tərəfdə təyin olunur**: post/şərh/bəyənmə/izləmə əməliyyatlarında `userId` artıq client-dən GÖNDƏRİLMİR — server sessiya cookie-sindən oxuyur. Bu, "başqasının adından" əməliyyat etməyin qarşısını alır.
- **bcrypt yalnız Node.js runtime-da**: `lib/password.ts` (bcryptjs) yalnız `register`/`login` route-larında import olunur; qalan bütün route-lar `lib/auth.ts`-dəki edge-safe (yalnız `jose`) funksiyalardan istifadə edir. Bu ayrım vacibdir — bcryptjs edge runtime-da "crypto modulu tapılmadı" xətası verir.
- **Server/serverless funksiya vaxtı minimum saxlanılıb**: Neon-a `@neondatabase/serverless`-in HTTP (fetch əsaslı) rejimi ilə qoşulur.
- **Şəkillər server-i keçmir**: brauzer birbaşa Cloudinary-ə (`unsigned` preset ilə) yükləyir — post şəkli də, profil şəkli də.
- **N+1 sorğu yoxdur**: lentdə müəllif (nickname, avatar, mavi tik), izləmə statusu və sayğaclar (bəyənmə/şərh) TƏK sorğuda gətirilir.
- **Kursor əsaslı pagination**: `OFFSET` əvəzinə `created_at` kursoru.

## Funksiyalar

- **Qeydiyyat/Giriş** — istifadəçi adı (3-20 simvol) + şifrə (min. 6 simvol). Hər kəsin YALNIZ öz hesabına girişi var.
- **Post** — mətn və/və ya şəkil + altında caption. Post edən şəxsin adı, avatarı və (varsa) mavi tiki görünür.
- **Bəyənmə / Şərh** — hər ikisində real istifadəçi adı göstərilir.
- **Profil** (`/profile/[id]`) — profil şəkli (öz profilində dəyişdirilə bilər), izləyən/izlədiyi sayları və siyahıları, o istifadəçinin postları.
- **İzləmə** — açıq profili dərhal izləyirsən; **gizli profilə** "sorğu" gedir, sahib öz profilində "Qəbul et / Rədd et" edə bilər. Hər postda müəllifin yanında birbaşa izləmə düyməsi var.
- **Mavi tik** — yalnız admin (`is_admin=true`) verə/geri ala bilər, digər istifadəçinin profilində düymə kimi görünür.
- **Komanda** (`/people`) — bütün heyəti adla axtarıb izləmək üçün.

## Quraşdırma

### 1. Neon (verilənlər bazası, pulsuz)
1. https://neon.tech ünvanında pulsuz hesab açın, yeni layihə yaradın.
2. Konsolda **SQL Editor**-ı açıb `schema.sql` faylının içindəkiləri işə salın.
3. **Connection string**-i kopyalayın (pooled, `?sslmode=require` daxil).

> ⚠️ Əvvəlki "anonim + ad-yalnız giriş" versiyasından keçirsinizsə: bu versiya əsaslı fərqli hesab modeli istifadə edir (şifrə tələb olunur). Ən sadə yol — köhnə cədvəlləri silib yenidən qurmaqdır (`schema.sql`-in başındakı qeydə baxın). Köhnə istifadəçilər yenidən qeydiyyatdan keçməlidir.

### 2. Cloudinary (şəkillər, pulsuz)
1. https://cloudinary.com ünvanında pulsuz hesab açın.
2. Dashboard-da **Cloud name**-i qeyd edin.
3. **Settings → Upload → Upload presets → Add upload preset**: Signing Mode = **Unsigned**, preset adını qeyd edin.

### 3. Sessiya açarı
`.env.local`-da `AUTH_SECRET` üçün təsadüfi, uzun bir mətn lazımdır:
```bash
openssl rand -base64 32
```

### 4. Lokal işə salma
```bash
npm install
cp .env.example .env.local
# .env.local faylını doldurun: DATABASE_URL, AUTH_SECRET, Cloudinary dəyişənləri
npm run dev
```

### 5. İlk admini təyin etmək (mavi tik vermək üçün)
Öz istifadəçi adınızla qeydiyyatdan keçdikdən sonra, Neon SQL Editor-da:
```sql
update users set is_admin = true where lower(username) = lower('sizin-istifadeci-adiniz');
```

### 6. Vercel-də yayımlama
1. Bu qovluğu GitHub-a atın.
2. https://vercel.com → **New Project** → repo-nu seçin.
3. **Environment Variables**: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.
4. Deploy edin.

## Fayl strukturu
```
app/
  page.tsx                          → giriş/qeydiyyat və ya lent
  layout.tsx, globals.css           → şrift, dizayn dəyişənləri
  people/page.tsx                   → komanda axtarışı
  profile/[id]/page.tsx             → profil (postlar, izlə, sorğular, gizlilik, avatar, mavi tik)
  api/auth/register, login          → hesab yaratma/giriş (Node.js runtime, bcrypt)
  api/auth/logout, me               → çıxış / hazırkı istifadəçi (edge)
  api/posts                         → lent (GET) + yeni post (POST) — müəllif sessiyadan
  api/posts/[id]/like               → bəyən/bəyənmədən çıx
  api/posts/[id]/comments           → şərhlər (GET/POST)
  api/users/search                  → komanda directory-si
  api/users/[id]                    → profil (GET) + gizlilik/avatar (PATCH)
  api/users/[id]/verify             → mavi tik ver/al (yalnız admin)
  api/users/[id]/posts              → istifadəçinin öz postları (gizlilik yoxlanışı ilə)
  api/users/[id]/follow             → izlə (POST) / izləməkdən çıx (DELETE)
  api/users/[id]/followers,following → siyahılar
  api/me/requests, api/requests/[followerId] → izləmə sorğuları
components/
  AuthGate, Feed, Composer, PostCard, CommentDrawer, ScrollReveal,
  FollowButton, UserListDrawer, Avatar, VerifiedBadge
lib/
  db.ts (Neon), auth.ts (edge-safe sessiya), password.ts (bcrypt, Node-only),
  useSession.ts (client hook), cloudinary.ts (upload), types.ts
schema.sql                          → Neon üçün cədvəllər (users, posts, likes, comments, follows)
```

## Dizayn
Tünd charcoal fon, qızılı (gold) əsas vurğu, teal/rust/sage/violet ikinci dərəcəli rənglər, Fraunces + Inter + JetBrains Mono şriftləri. Lentdə scroll zamanı postlar yumşaq görünür, aşağı çatanda avtomatik növbəti səhifə yüklənir (sonsuz scroll).
