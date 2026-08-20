# Zal Lenti

Ofisiantlar üçün **anonim** daxili lent: adla "giriş" (şifrəsiz), anonim mətn/şəkil postu, bəyənmə (like), şərh — üstəlik **şəxsi profil, izləmə (follow) və izləmə sorğuları**. Next.js 14 + Neon Postgres + Cloudinary + Vercel üçün hazırlanıb.

## Yeni: Profil və İzləmə

- **Profil səhifəsi** (`/profile/[id]`) — ad, izləyən/izlədiyi sayları (klikləyəndə siyahı açılır), gizlilik vəziyyəti.
- **İzlə / İzləməkdən çıx** — açıq profil dərhal izlənir; **gizli profil** üçün "sorğu" göndərilir, sahibi öz profilində "Qəbul et / Rədd et" ilə cavablandırır.
- **Komanda səhifəsi** (`/people`) — adla axtarış, hər kəsi izləmək üçün.
- Postlar hələ də **tam anonimdir** — profil/izləmə sistemi ayrı bir sosial qatdır, kimin hansı postu yazdığını göstərmir.

> ⚠️ Qeyd: postlar anonim olduğu üçün, "kimi izləyirəm" heç vaxt "kimin postudur"a bağlanmır — bu, məqsədli dizayn qərarıdır.


## Texniki qərarlar (niyə belə edildi)

- **Server/serverless funksiya vaxtı minimum saxlanılıb**: Neon-a `@neondatabase/serverless`-in HTTP (fetch əsaslı) rejimi ilə qoşulur — TCP pool açmır, hər sorğu tək bir HTTP call-dır, "cold start" demək olar yoxdur.
- **Şəkillər server-i keçmir**: brauzer birbaşa Cloudinary-ə (`unsigned` preset ilə) yükləyir. Vercel funksiyası şəkil faylını heç görmür → funksiya müddəti və trafik minimaldır.
- **N+1 sorğu yoxdur**: lent siyahısında bəyənmə/şərh sayları və "mən bəyənmişəm?" statusu TƏK sorğuda alt-sorğularla gətirilir.
- **Kursor əsaslı pagination**: `OFFSET` əvəzinə `created_at` kursoru — böyüdükcə də sorğu sürəti sabit qalır.
- **Login şifrəsizdir**: brauzerdə təsadüfi `uuid` yaradılır, adla birlikdə saxlanılır. Server yalnız bu id-ni "istifadəçi" kimi tanıyır. Postlar/şərhlər lentdə HEÇ KİMƏ ad göstərmir (tam anonim) — server tərəfdə id yalnız bəyənmənin təkrarlanmaması və "bu mənimdir" işarəsi üçün istifadə olunur.

## Quraşdırma

### 1. Neon (verilənlər bazası, pulsuz)
1. https://neon.tech ünvanında pulsuz hesab açın, yeni layihə yaradın.
2. Konsolda **SQL Editor**-ı açıb `schema.sql` faylının içindəkiləri işə salın.
3. **Connection string**-i kopyalayın (pooled, `?sslmode=require` daxil).

> Artıq işlək layihəniz varsa (əvvəlki versiyadan yenilənirsinizsə): `schema.sql`-i yenidən işə salmaq kifayətdir — bütün əmrlər `if not exists` / `add column if not exists` ilə yazılıb, mövcud datanı pozmur, sadəcə `is_private` sütununu və `follows` cədvəlini əlavə edir.

### 2. Cloudinary (şəkillər, pulsuz)
1. https://cloudinary.com ünvanında pulsuz hesab açın.
2. Dashboard-da **Cloud name**-i qeyd edin.
3. **Settings → Upload → Upload presets → Add upload preset**:
   - Signing Mode: **Unsigned**
   - (istəyə görə) Folder: `zal-lenti`
   - Preset adını qeyd edin.

### 3. Lokal işə salma
```bash
npm install
cp .env.example .env.local
# .env.local faylını öz Neon/Cloudinary məlumatlarınızla doldurun
npm run dev
```
`http://localhost:3000` ünvanında açılacaq.

### 4. Vercel-də yayımlama
1. Bu qovluğu GitHub-a atın (və ya `vercel` CLI ilə birbaşa deploy edin).
2. https://vercel.com → **New Project** → repo-nu seçin.
3. **Environment Variables** bölməsində 3 dəyişəni əlavə edin:
   - `DATABASE_URL`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
4. Deploy edin. Bir neçə saniyəyə hazır olacaq.

## Fayl strukturu
```
app/
  page.tsx                          → giriş / lent keçidi
  layout.tsx, globals.css           → şrift, dizayn dəyişənləri
  people/page.tsx                   → komanda axtarışı / kəşf
  profile/[id]/page.tsx             → profil (stats, izlə, sorğular, gizlilik)
  api/session                       → "giriş" (ad ilə istifadəçi yaradır/yeniləyir)
  api/posts                         → lent (GET, kursor pagination) + yeni post (POST)
  api/posts/[id]/like               → bəyən/bəyənmədən çıx (toggle)
  api/posts/[id]/comments           → şərhlər (GET/POST)
  api/users/search                  → komanda directory-si (axtarış)
  api/users/[id]                    → profil (GET) + gizlilik dəyişimi (PATCH)
  api/users/[id]/follow             → izlə (POST) / izləməkdən çıx (DELETE)
  api/users/[id]/followers          → izləyənlər siyahısı
  api/users/[id]/following          → izlədikləri siyahısı
  api/me/requests                   → mənə gələn gözləyən sorğular
  api/requests/[followerId]         → sorğunu qəbul/rədd et
components/
  NameGate, Composer, Feed, PostCard, CommentDrawer, ScrollReveal,
  FollowButton, UserListDrawer
lib/
  db.ts (Neon bağlantısı), identity.ts (client-side "giriş"), types.ts
schema.sql                          → Neon üçün cədvəllər (users, posts, likes, comments, follows)
```

## Dizayn
Eyni restoran alətlər ailəsinin görünüşü: tünd charcoal fon, qızılı (gold) əsas vurğu, teal/rust/sage/violet ikinci dərəcəli rənglər, Fraunces (başlıq) + Inter (mətn) + JetBrains Mono (vaxt/say) şriftləri. Lentdə scroll zamanı postlar `IntersectionObserver` ilə yumşaq görünür (`scroll-reveal` sinfi), aşağı çatanda avtomatik növbəti səhifə yüklənir (sonsuz scroll).
