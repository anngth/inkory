# Kế hoạch chuyển frontend sang vinext

> Trạng thái: **đã thực hiện** ngày 2026-12-06 trên nhánh `feat/vinext` (vinext 1.4.7, React 19.3.1, Node standalone, proxy `/api` cùng domain).
>
> **Những điểm thực tế khác với kế hoạch:**
> - vinext tự nhận `src/pages/` là Pages Router, nên các màn hình cũ được đổi tên thành `src/screens/`; route nằm trong `src/app/`.
> - Giữ `react-syntax-highlighter` nhưng import trực tiếp bản Prism đồng bộ (`dist/esm/prism`). File index của thư viện nạp các biến thể async kế thừa `React.PureComponent`, bị lỗi trong RSC. Code được tô màu bằng class CSS nên theo được dark mode. Trang đọc không tải chunk tô màu (khoảng 768 kB); chỉ Preview của editor nạp nó theo kiểu lazy.
> - Store zustand toàn cục được thay bằng store tạo riêng cho mỗi request (`AuthProvider initialUser`), để SSR không chia sẻ người dùng giữa các request.
> - vinext chỉ lấy IP của client từ header (`cf-connecting-ip`, `x-real-ip`, `x-forwarded-for`), không lấy từ socket. Khi lên production, frontend bắt buộc phải đứng sau reverse proxy hoặc CDN.
> - Backend: thêm `?noView=1`; `FRONTEND_URL` nhận danh sách ngăn cách bằng dấu phẩy.
> - Trong dev, các dependency chỉ được nạp lazy (Preview) phải khai báo trong `optimizeDeps.include`, nếu không Vite sẽ tải lại trang giữa chừng.
> - Kiểm thử tự động: các bộ smoke trong `backend/test/smoke/` (chạy trong CI, cả gọi trực tiếp lẫn qua proxy `/api`).

## 0. Bối cảnh

- **Hiện tại:** SPA dùng Vite 8.3 + React 19.2.7 + React Router 7.18. Mọi dữ liệu đều lấy phía client bằng axios gọi tới NestJS (`VITE_API_URL`). Đăng nhập dùng cookie HttpOnly `token` do backend đặt. Có 12 route và 18 file import `react-router-dom` (khoảng 71 chỗ dùng `Link`/`useNavigate`/`useParams`…).
- **vinext:** viết lại API của **Next.js 16** trên Vite (plugin `vinext`) của Cloudflare. Bản 1.0 đã phát hành, nhưng README vẫn ghi *"Under active development… not yet a drop-in replacement for every application"*. Nó hỗ trợ App Router, RSC, Server Actions, route handler, middleware, `next/link`, `next/navigation`, `next/headers`, Metadata API, ISR, static export, và Node standalone.
- **Yêu cầu phiên bản (peer dependency):** `react`/`react-dom` **^19.3.1** (hiện là 19.2.7, phải nâng), `vite` ^8 (đạt), `@vitejs/plugin-react` ^5.1.4 hoặc ^6 (đạt, đang dùng 6.0.2). App Router cần thêm `@vitejs/plugin-rsc` và `react-server-dom-webpack`; trên Cloudflare **không** khai báo `rsc()` thủ công, nếu không build sẽ báo lỗi trùng plugin.
- **Mục tiêu khi chuyển:**
  - SSR/SEO cho trang bài viết, Profile và Tag: HTML có sẵn nội dung, có thẻ `<title>`/OG.
  - Render Markdown phía server để bỏ khoảng 770 kB `react-syntax-highlighter` khỏi bundle client của trang đọc.
  - Có lựa chọn deploy lên Cloudflare Workers.
- **Không thay đổi:** backend NestJS + Postgres vẫn là một service riêng.

## 1. Quyết định kiến trúc

| Chủ đề | Quyết định đề xuất |
|--------|--------------------|
| Router | **App Router** (`app/`), vì cần RSC để render nội dung phía server. |
| Gọi API | Thêm **proxy cùng origin** `/api/*`, là route handler `app/api/[...path]/route.ts` chuyển tiếp tới NestJS. Trình duyệt chỉ nói chuyện với domain của frontend, nên cookie `token` là cookie first-party; server component đọc được bằng `cookies()` và gửi kèm khi gọi API. |
| Đăng nhập ở server | Hàm `getSession()` đặt trong `lib/server/api.ts`: đọc cookie, gọi `GET /auth/me`, có cache trong từng request. Layout truyền `initialUser` xuống `AuthProvider` để store zustand có sẵn dữ liệu, không bị nháy giao diện. |
| Phân tách server/client | **Server component:** layout, Home/Tag/Search (danh sách), trang bài viết (nội dung, thông tin tác giả, danh sách response), Profile. **Client component (`'use client'`):** Header (menu, ô tìm kiếm), ClapButton, nút bookmark/follow, form response, StoryEditor, Login/Register, Settings, nút "Show more stories". |
| Markdown | `MarkdownBody` chạy phía server. Đổi `react-syntax-highlighter` sang một bộ tô màu chạy ở server (ví dụ `shiki`); quyết định cụ thể ở bước spike. Preview trong editor vẫn render phía client. |
| Biến môi trường | `VITE_API_URL` đổi thành `API_URL` (chỉ server dùng, trỏ tới NestJS) và `NEXT_PUBLIC_SITE_URL`. Client gọi `/api/...` tương đối, không cần biết URL của backend. |
| Deploy | Bước đầu dùng **Node standalone** (`output: "standalone"`, rồi `node dist/standalone/server.js`) để giữ đơn giản. Cloudflare Workers (`npx @vinext/cloudflare deploy`) làm ở phase sau. |

## 2. Tác động tới backend (phải làm cùng đợt)

1. **Rate limit:** khi SSR, request tới NestJS đến từ server frontend, nên mọi người dùng sẽ dùng chung một IP. Cách xử lý:
   - Proxy và `serverFetch` chuyển tiếp header `X-Forwarded-For` (IP thật của client).
   - Backend đặt `TRUST_PROXY=1`, và chỉ tin header này từ IP của frontend.
   - Nếu không làm, giới hạn 10 lần/phút cho login sẽ áp lên tất cả người dùng cộng lại.
2. **Chặn Origin lạ (CSRF):** request đi qua proxy có Origin là chính frontend.
   - Proxy phải giữ nguyên header `Origin` gốc.
   - Đặt `FRONTEND_URL` thành domain mới.
3. **Cookie:** backend vẫn đặt cookie `token`. Qua proxy, cookie thuộc domain của frontend; giữ `SameSite=Lax`, `Secure` ở production. Không cần đổi code, chỉ kiểm tra lại.
4. **CORS:** khi đã dùng proxy cùng origin thì CORS gần như không còn cần. Giữ cấu hình hiện tại cho tới khi gỡ hẳn đường gọi trực tiếp.

## 3. Các phase

### Phase 0: Spike (0,5 ngày, nhánh riêng, có thể bỏ đi)
- Nâng `react`/`react-dom` lên ^19.3.1 trên nhánh hiện tại; chạy build, e2e và đi lại trên trình duyệt để tách riêng rủi ro của việc nâng React.
- Tạo `app/layout.tsx` và `app/page.tsx` tối thiểu, `vite.config.ts` với `plugins: [vinext()]`, và `npm i vinext @vitejs/plugin-rsc react-server-dom-webpack`.
- Kiểm tra:
  - Tailwind v4 qua `@tailwindcss/postcss` (`vinext init` đổi tên `postcss.config.js` thành `.cjs`) và `@import "tailwindcss"` cùng `@config`.
  - Dark mode bằng biến CSS.
  - `lucide-react` trong server component.
  - `react-markdown` chạy được trong RSC.
  - Server component gọi `fetch(API_URL)` có gửi kèm cookie.
- **Điều kiện dừng:** nếu Tailwind, RSC hoặc proxy cookie không chạy được, dừng lại và đánh giá lại (phương án thay thế: Next.js 16 chính thức, hoặc giữ SPA và thêm prerender cho các trang đọc).

### Phase 1: Khung ứng dụng và route (1 ngày)
- Chạy `npx vinext init --platform=node`, đặt `output: "standalone"` trong `next.config.ts`, và `"type": "module"`.
- Tạo cấu trúc route:
  ```
  app/layout.tsx                      Header + AuthProvider(initialUser)
  app/page.tsx                        For you
  app/feed/page.tsx                   Following (cần đăng nhập)
  app/tag/[name]/page.tsx
  app/search/page.tsx                 searchParams
  app/article/[id]/page.tsx           + generateMetadata
  app/article/[id]/edit/page.tsx      client (StoryEditor)
  app/write/page.tsx                  client
  app/profile/[username]/page.tsx     + generateMetadata
  app/bookmarks/page.tsx              cần đăng nhập
  app/settings/page.tsx               client
  app/login/page.tsx, app/register/page.tsx
  app/not-found.tsx
  app/api/[...path]/route.ts          proxy tới NestJS
  ```
- Chuyển `src/index.css` vào `app/globals.css` và giữ nguyên design tokens.
- Bỏ `src/main.tsx`, `src/App.tsx`, `index.html`, `BrowserRouter`, và gỡ `react-router-dom`.

### Phase 2: Lớp dữ liệu và đăng nhập (1 ngày)
- `lib/server/api.ts`: `serverFetch(path, init)` gửi cookie và `X-Forwarded-For`, ném lỗi `notFound()` khi gặp 404.
- `lib/api.ts` (client): đổi `baseURL` thành `/api`, giữ `withCredentials`, bỏ việc đặt `Content-Type` mặc định như hiện nay. Interceptor 401 dùng `router.push('/login')` thay cho `window.location`.
- Trang yêu cầu đăng nhập (Feed, Bookmarks, Write, Edit, Settings): kiểm tra ở server và `redirect('/login')`, thay cho `useEffect` + `navigate` hiện tại.
- Sau login/logout: gọi `router.refresh()` để server component render lại với session mới.

### Phase 3: Chuyển từng trang (1–1,5 ngày)
- Đổi API router:
  - `Link` từ react-router sang `next/link`; prop `to` đổi thành `href`.
  - `NavLink` sang `Link` cộng `usePathname()` để đánh dấu tab đang chọn.
  - `useNavigate` sang `useRouter` (`push`/`back`); `useParams` và `useSearchParams` lấy từ `next/navigation`.
- Trang đọc chuyển sang server component. Phần tương tác tách thành component client nhỏ:
  - `ClapButton`, `BookmarkButton`, `FollowButton`
  - `ResponseForm`, `DeleteResponseButton`
  - `LoadMore`: gọi `/api/articles?page=n` từ client, hoặc dùng server action.
- `generateMetadata` cho bài viết (title, subtitle làm description, ảnh bìa làm OG image) và cho Profile.
- `ArticleView`: hai thanh hành động dùng chung state vỗ tay qua một context nhỏ; sửa luôn hạn chế hiện tại là số ở thanh trên không cập nhật.
- `viewCount`: chỉ tăng ở trang xem bài. Trang Edit dùng endpoint riêng hoặc tham số `?noView=1` (cần sửa backend), để sửa lỗi Edit cũng làm tăng lượt xem.

### Phase 4: Kiểm thử và hoàn thiện (1 ngày)
- `e2e.mjs`, `sec.mjs`, `race.mjs` gọi API trực tiếp nên không cần đổi. Chạy thêm cả ba **qua proxy** (`BASE=http://localhost:3001/api`) để kiểm tra việc chuyển tiếp cookie, Origin và IP.
- Đi lại toàn bộ luồng trên trình duyệt: desktop, mobile 375px, dark mode.
- Thêm kiểm tra SSR: `curl /article/:id` phải trả HTML có sẵn tiêu đề và nội dung bài, cùng thẻ `<meta property="og:title">`; bài nháp trả 404 cho khách và 200 cho tác giả (có cookie).
- So sánh kích thước bundle client của trang bài viết trước và sau.
- Cập nhật `docs/setup.md`, `deployment.md`, `architecture.md`, `AGENTS.md`, và script `npm run dev/build/start`.

### Phase 5 (tùy chọn): Cloudflare Workers
- `npx vinext init --platform=cloudflare`, `cloudflare.config.ts`, rồi `npx @vinext/cloudflare deploy --preview`.
- Backend NestJS vẫn chạy ở nơi khác; trên Workers, proxy gọi tới URL công khai của backend.

**Tổng ước tính:** khoảng 4,5–5 ngày công nếu spike thành công.

## 4. Rủi ro và cách giảm thiểu

| Rủi ro | Giảm thiểu |
|--------|------------|
| vinext chưa tương thích hoàn toàn (README thừa nhận) | Làm spike trước, có điều kiện dừng; dùng tính năng ổn định (App Router cơ bản, không dùng `cacheComponents`/PPR). |
| Nâng React 19.2 lên 19.3 | Nâng và kiểm tra riêng ở Phase 0, trước khi động vào router. |
| Tailwind v4 + `@config` + PostCSS trong pipeline của vinext | Kiểm tra trong spike; dự phòng bằng `@tailwindcss/vite`. |
| Thư viện tô màu code nặng trong RSC | Chọn bộ tô màu chạy ở server; editor preview tải động phía client. |
| Rate limit / IP / Origin sai khi đi qua proxy | Các mục ở phần 2, kiểm chứng bằng `sec.mjs` chạy qua proxy. |
| `next/image` không tối ưu ảnh lúc build | Vẫn dùng `<img>` (ảnh đã ở Cloudinary). |
| Lockfile và dependency lớn hơn | Gỡ `react-router-dom` và `react-syntax-highlighter` nếu thay được. |

## 5. Điều kiện hoàn thành
- Mọi route hiện có chạy dưới vinext với giao diện không đổi. Giao diện trước khi chuyển đổi là chuẩn so sánh.
- Trang bài viết, Profile và Tag trả HTML render phía server, có metadata.
- e2e 68/68, sec 37/37, race OK, chạy cả trực tiếp lẫn qua proxy; `tsc`, build và lint đều sạch.
- Không còn `react-router-dom`, `index.html` và `src/main.tsx`; tài liệu đã cập nhật.

## 6. Cần quyết định trước khi bắt đầu
1. Deploy đích: **Node standalone** (đề xuất cho bước đầu) hay Cloudflare Workers ngay từ đầu?
2. Chấp nhận dùng proxy cùng origin `/api` (cookie first-party), hay giữ kiểu gọi API khác domain?
3. Đổi bộ tô màu code (ví dụ `shiki`) để giảm bundle, hay giữ `react-syntax-highlighter` ở phía client?

Nguồn: [github.com/cloudflare/vinext](https://github.com/cloudflare/vinext), [Cloudflare blog: Vinext 1.0](https://blog.cloudflare.com/vinext-nextjs-on-vite/).
