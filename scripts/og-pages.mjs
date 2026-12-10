// Tạo bản index.html riêng cho từng trang chính sau khi build,
// để Zalo / Facebook / Google đọc đúng tiêu đề và mô tả của từng trang
// (các bot này không chạy JavaScript nên chỉ thấy thẻ meta trong HTML gốc).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://danangdoor.com';
const DIST = 'dist';
const HOTLINE = 'Hotline: 0904.678.323.';

const pages = {
  '/gioi-thieu': {
    title: 'Giới thiệu BOSS Đà Nẵng - Cửa Cuốn & Cửa Tự Động Cao Cấp',
    description: `BOSS Đà Nẵng chuyên cung cấp, thi công và sửa chữa cửa cuốn BossDoor, cửa trượt tự động, barrier & nhôm kính tại Đà Nẵng và miền Trung. ${HOTLINE}`,
  },
  '/ho-so-nang-luc': {
    title: 'Hồ Sơ Năng Lực Công Ty TNHH MTV TM & DV BOSS Đà Nẵng',
    description: `Hồ sơ năng lực BOSS Đà Nẵng: thông tin doanh nghiệp, lĩnh vực hoạt động, sản phẩm và các công trình cửa cuốn, cửa tự động tiêu biểu. ${HOTLINE}`,
  },
  '/san-pham': {
    title: 'Sản Phẩm Cửa Cuốn, Cửa Tự Động Chính Hãng | BOSS Đà Nẵng',
    description: `Cửa cuốn BossDoor, cửa kéo, cửa trượt tự động, barrier và nhôm kính cao cấp chính hãng, bảo hành đến 10 năm tại Đà Nẵng. ${HOTLINE}`,
  },
  '/bang-gia': {
    title: 'Bảng giá cửa cuốn, cửa kéo Đà Nẵng chính hãng 2026 | BossDoor',
    description: `Bảng giá cập nhật 2026 cửa cuốn, cửa kéo, cửa tự động chính hãng tại Đà Nẵng. Khảo sát, đo đạc tận nơi miễn phí. ${HOTLINE}`,
  },
  '/dich-vu': {
    title: 'Dịch Vụ Lắp Đặt & Sửa Chữa Cửa Cuốn 24/7 | BOSS Đà Nẵng',
    description: `Lắp đặt, bảo trì và sửa chữa cửa cuốn, cửa tự động, barrier tận nơi 24/7 tại Đà Nẵng. Kỹ thuật đến nhanh, linh kiện chính hãng. ${HOTLINE}`,
  },
  '/cong-trinh': {
    title: 'Công Trình Tiêu Biểu | BOSS Đà Nẵng',
    description: `Các công trình cửa cuốn, cửa tự động BOSS Đà Nẵng đã thi công cho nhà ở, biệt thự, cửa hàng và trung tâm thương mại. ${HOTLINE}`,
  },
  '/tin-tuc': {
    title: 'Tin Tức & Kinh Nghiệm Chọn Cửa Cuốn | BOSS Đà Nẵng',
    description: `Kinh nghiệm chọn, sử dụng và bảo trì cửa cuốn, cửa tự động, cùng tin tức mới từ BOSS Đà Nẵng. ${HOTLINE}`,
  },
  '/lien-he': {
    title: 'Liên Hệ BOSS Đà Nẵng - Khảo Sát Miễn Phí',
    description: `Liên hệ BOSS Đà Nẵng để được khảo sát, đo đạc tận nơi miễn phí và báo giá cửa cuốn, cửa tự động. ${HOTLINE}`,
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const base = readFileSync(join(DIST, 'index.html'), 'utf8');

const setAttr = (html, pattern, value) => {
  const out = html.replace(pattern, (_m, pre) => `${pre}${value}"`);
  return out;
};

for (const [path, { title, description }] of Object.entries(pages)) {
  const url = SITE + path;
  const t = esc(title);
  const d = esc(description);
  let html = base.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`);
  html = setAttr(html, /(<meta name="title" content=")[^"]*"/, t);
  html = setAttr(html, /(<meta name="description" content=")[^"]*"/, d);
  html = setAttr(html, /(<link rel="canonical" href=")[^"]*"/, url);
  html = setAttr(html, /(<meta property="og:url" content=")[^"]*"/, url);
  html = setAttr(html, /(<meta property="og:title" content=")[^"]*"/, t);
  html = setAttr(html, /(<meta property="og:description" content=")[^"]*"/, d);
  html = setAttr(html, /(<meta name="twitter:url" content=")[^"]*"/, url);
  html = setAttr(html, /(<meta name="twitter:title" content=")[^"]*"/, t);
  html = setAttr(html, /(<meta name="twitter:description" content=")[^"]*"/, d);
  const dir = join(DIST, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}
console.log(`og-pages: đã tạo ${Object.keys(pages).length} trang có thẻ chia sẻ riêng`);
