const fs = require('fs');
const path = require('path');

const distHtmlPath = path.join(__dirname, '../dist/index.html');
const customHtmlPath = path.join(__dirname, '../web/index.html');

if (!fs.existsSync(distHtmlPath)) {
  console.error('❌ dist/index.html 없음. 먼저 expo export 실행해주세요.');
  process.exit(1);
}

const distHtml = fs.readFileSync(distHtmlPath, 'utf-8').replace(
  /<title[^>]*>[\s\S]*?<\/title>\s*/i,
  ''
);
const customHtml = fs.readFileSync(customHtmlPath, 'utf-8');

const customHeadMatch = customHtml.match(/<head>([\s\S]*?)<\/head>/);
if (!customHeadMatch) {
  console.error('❌ web/index.html에서 <head> 추출 실패');
  process.exit(1);
}

const customHeadContent = customHeadMatch[1]
  .replace(/<meta charset[\s\S]*?\/>/g, '')
  .replace(/<meta httpEquiv[\s\S]*?\/>/g, '')
  .replace(/<meta name="viewport"[\s\S]*?\/>/g, '')
  .trim();

const injected = distHtml
  .replace('</head>', `\n  ${customHeadContent}\n  </head>`)
  .replace('<html lang="en">', '<html lang="ko">');

fs.writeFileSync(distHtmlPath, injected);
console.log('✅ dist/index.html에 메타태그/JSON-LD 삽입 완료');

// og-image 파일을 dist 폴더로 복사
const ogImageSrc = path.join(__dirname, '../web/og-image-final.jpg');
const ogImageDest = path.join(__dirname, '../dist/og-image-final.jpg');
if (fs.existsSync(ogImageSrc)) {
  fs.copyFileSync(ogImageSrc, ogImageDest);
  console.log('✅ og-image-final.jpg dist 폴더로 복사 완료');
} else {
  console.log('❌ og-image-final.jpg 파일을 web/ 폴더에서 찾을 수 없음');
}

// sitemap.xml 파일을 dist 폴더로 복사
const sitemapSrc = path.join(__dirname, '../web/sitemap.xml');
const sitemapDest = path.join(__dirname, '../dist/sitemap.xml');
if (fs.existsSync(sitemapSrc)) {
  fs.copyFileSync(sitemapSrc, sitemapDest);
  console.log('✅ sitemap.xml dist 폴더로 복사 완료');
}

// robots.txt 파일을 dist 폴더로 복사
const robotsSrc = path.join(__dirname, '../public/robots.txt');
const robotsDest = path.join(__dirname, '../dist/robots.txt');
if (fs.existsSync(robotsSrc)) {
  fs.copyFileSync(robotsSrc, robotsDest);
  console.log('✅ robots.txt dist 폴더로 복사 완료');
}

// llms.txt 파일을 dist 폴더로 복사
const llmsSrc = path.join(__dirname, '../public/llms.txt');
const llmsDest = path.join(__dirname, '../dist/llms.txt');
if (fs.existsSync(llmsSrc)) {
  fs.copyFileSync(llmsSrc, llmsDest);
  console.log('✅ llms.txt dist 폴더로 복사 완료');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadFaqItems() {
  const faqTsx = fs.readFileSync(
    path.join(__dirname, '../src/components/FaqAccordion.tsx'),
    'utf-8'
  );
  const marker = 'const FAQ_ITEMS = [';
  const start = faqTsx.indexOf(marker);
  const block = faqTsx.slice(start + marker.length).split('];', 1)[0];
  const re = /q: '((?:\\'|[^'])*)',\s*\n\s*a: '((?:\\'|[^'])*)'/g;
  const items = [];
  let match;
  while ((match = re.exec(block)) !== null) {
    items.push({
      q: match[1].replace(/\\'/g, "'"),
      a: match[2].replace(/\\'/g, "'"),
    });
  }
  return items;
}

const restaurantsPath = path.join(__dirname, '../src/data/restaurants.json');
const restaurants = JSON.parse(fs.readFileSync(restaurantsPath, 'utf-8'));

const restaurantCount = restaurants.length;
const speakableSummary = `현지 거주자가 직접 다녀온 막탄·세부 맛집 ${restaurantCount}곳을 지역과 메뉴별로 정리했습니다. 지도 위치, 블로그 후기, 픽업·드랍 예약 문의까지 한 번에 확인하세요.`;

const articleBlocks = restaurants
  .map(({ name, zone, menuType, desc, link }) => {
    const blogLink = link
      ? `\n      <p><a href="${escapeHtml(link)}">블로그 후기</a></p>`
      : '';
    return `    <article>
      <h3>${escapeHtml(name)}</h3>
      <p>지역: ${escapeHtml(zone)} · 메뉴: ${escapeHtml(menuType)}</p>
      <p>${escapeHtml(desc)}</p>${blogLink}
    </article>`;
  })
  .join('\n');

const faqHtml = loadFaqItems()
  .map(
    ({ q, a }) =>
      `    <h3>${escapeHtml(q)}</h3>\n    <p>${escapeHtml(a)}</p>`
  )
  .join('\n');

const seoSection = `<section id="matzip-seo-list" aria-label="세부 막탄 맛집 목록">
  <h1>세부·막탄 맛집 가이드</h1>
  <p class="speakable-summary">${escapeHtml(speakableSummary)}</p>
  <h2>세부 막탄 맛집 가이드</h2>
${articleBlocks}
</section>
<section aria-label="자주 묻는 질문">
  <h2>자주 묻는 질문</h2>
${faqHtml}
</section>
<footer>
  <p>운영: 세부여행플래너</p>
  <p><a href="https://cebuplanner.com">세부여행플래너 홈</a> · <a href="https://pf.kakao.com/_xcjmfj/chat">카카오톡 예약 문의</a> · <a href="https://blog.naver.com/aalove0902">네이버 블로그</a></p>
</footer>`;

let distHtmlWithSeo = fs.readFileSync(distHtmlPath, 'utf-8');
distHtmlWithSeo = distHtmlWithSeo.replace(
  'You need to enable JavaScript to run this app.',
  '이 페이지는 자바스크립트를 켜야 지도와 필터를 사용할 수 있습니다.'
);
const rootRegex = /(<div\s+id="root"[^>]*>)([\s\S]*?)(<\/div>)/i;
const rootMatch = distHtmlWithSeo.match(rootRegex);

if (rootMatch && rootMatch[2].trim() === '') {
  distHtmlWithSeo = distHtmlWithSeo.replace(
    rootRegex,
    `$1\n${seoSection}\n  $3`
  );
  fs.writeFileSync(distHtmlPath, distHtmlWithSeo);
  console.log(`✅ ${restaurants.length}개 맛집 목록을 #root에 삽입 완료`);
}
