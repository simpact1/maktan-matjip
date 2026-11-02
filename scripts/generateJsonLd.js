const fs = require('fs');
const path = require('path');

const restaurants = JSON.parse(
  fs
    .readFileSync(path.join(__dirname, '../src/data/restaurants.json'), 'utf-8')
    .replace(/^\uFEFF/, '')
);

const itemListElement = restaurants.map((r, index) => {
  const restaurant = {
    '@type': 'Restaurant',
    name: r.name,
    description: r.desc,
    servesCuisine: r.menuType,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: r.lat,
      longitude: r.lng,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Cebu',
      addressCountry: 'PH',
    },
  };
  if (r.link) {
    restaurant.url = r.link;
  }

  return {
    '@type': 'ListItem',
    position: index + 1,
    item: restaurant,
  };
});

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: '세부·막탄 맛집 목록',
  itemListElement,
};

const scriptTag = `\n    <!-- JSON-LD: 맛집 목록 -->\n    <script type="application/ld+json">\n    ${JSON.stringify(jsonLd, null, 2)}\n    </script>\n`;

const htmlPath = path.join(__dirname, '../web/index.html');
let html = fs.readFileSync(htmlPath, 'utf-8');

html = html.replace(
  /    <!-- JSON-LD: LocalBusiness 평점 -->[\s\S]*?    <\/script>\n/,
  ''
);
html = html.replace(
  /    <!-- JSON-LD: 맛집 목록 -->[\s\S]*?    <\/script>\n/,
  ''
);
html = html.replace(
  '    <meta property="og:image"',
  `${scriptTag}    <meta property="og:image"`
);

fs.writeFileSync(htmlPath, html);
console.log(`✅ ${restaurants.length}개 맛집 ItemList JSON-LD 생성 완료`);
