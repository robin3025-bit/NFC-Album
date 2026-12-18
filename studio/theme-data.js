// Keep published category and design IDs stable when reordering or adding artwork.
const studioThemeData = [
  {
    "id": "retro",
    "name": "레트로·아날로그",
    "designs": [
      {
        "id": "retro-01",
        "name": "7080 음악다방",
        "background": "backgrounds/retro.webp",
        "baseColor": "#23150e",
        "textColor": "#ffe5bb",
        "accentColor": "#ffc178",
        "appearance": {
          "font": "serif",
          "frame": "square"
        }
      }
    ]
  },
  {
    "id": "sentimental",
    "name": "감성·서정",
    "designs": [
      {
        "id": "sentimental-01",
        "name": "노을 편지",
        "background": "backgrounds/sentimental.webp",
        "baseColor": "#463246",
        "textColor": "#fff4ee",
        "accentColor": "#f3c3d5"
      }
    ]
  },
  {
    "id": "nature",
    "name": "자연·힐링",
    "designs": [
      {
        "id": "nature-01",
        "name": "숲속 호수",
        "background": "backgrounds/nature.webp",
        "baseColor": "#123c2f",
        "textColor": "#f4ffe7",
        "accentColor": "#b5e28b"
      }
    ]
  },
  {
    "id": "future",
    "name": "미래·SF",
    "designs": [
      {
        "id": "future-01",
        "name": "네온 시티",
        "background": "backgrounds/future.webp",
        "baseColor": "#111b48",
        "textColor": "#e6f4ff",
        "accentColor": "#79e4ff",
        "appearance": {
          "frame": "square",
          "buttons": "outline"
        }
      }
    ]
  },
  {
    "id": "romance",
    "name": "사랑·로맨틱",
    "designs": [
      {
        "id": "romance-01",
        "name": "장미빛 저녁",
        "background": "backgrounds/romance.webp",
        "baseColor": "#50202c",
        "textColor": "#fff0ed",
        "accentColor": "#ffb4bc"
      }
    ]
  },
  {
    "id": "minimal",
    "name": "모던·미니멀",
    "designs": [
      {
        "id": "minimal-01",
        "name": "따뜻한 여백",
        "background": "backgrounds/minimal.webp",
        "baseColor": "#e8ded0",
        "textColor": "#332b25",
        "accentColor": "#795c42"
      }
    ]
  },
  {
    "id": "classic",
    "name": "클래식·명품",
    "designs": [
      {
        "id": "classic-01",
        "name": "블랙 골드",
        "background": "backgrounds/classic.svg",
        "baseColor": "#121110",
        "textColor": "#fff0cc",
        "accentColor": "#d5ad63",
        "appearance": {
          "font": "serif",
          "buttons": "outline"
        }
      }
    ]
  },
  {
    "id": "art",
    "name": "예술·판타지",
    "designs": [
      {
        "id": "art-01",
        "name": "몽환적인 색채",
        "background": "backgrounds/art.svg",
        "baseColor": "#2b2149",
        "textColor": "#fff5ff",
        "accentColor": "#dfb8ff"
      }
    ]
  },
  {
    "id": "travel",
    "name": "여행·추억",
    "designs": [
      {
        "id": "travel-01",
        "name": "여행 엽서",
        "background": "backgrounds/travel.svg",
        "baseColor": "#dfc9aa",
        "textColor": "#3e2b1d",
        "accentColor": "#805131",
        "appearance": {
          "frame": "square"
        }
      }
    ]
  },
  {
    "id": "season",
    "name": "계절·이벤트",
    "designs": [
      {
        "id": "season-01",
        "name": "겨울 축제",
        "background": "backgrounds/season.svg",
        "baseColor": "#0c292c",
        "textColor": "#fff7dd",
        "accentColor": "#efc475"
      }
    ]
  }
];

/* id, name, base, text, accent, pattern, frame, player, font, layout */
const studioThemeAdditions = {
  retro: [
    ['retro-02', '카세트 클럽', '#432719', '#fff2ce', '#ffc879', 'grooves', 'print', 'deck', 'mono', 'split'],
    ['retro-03', '아날로그 극장', '#451923', '#fff1e1', '#ffa89a', 'marquee', 'arch', 'rail', 'serif', 'feature'],
    ['retro-04', '갤러그 아케이드', '#0b0e1d', '#eef6ff', '#3ef0ff', 'arcade', 'pixel', 'arcade', 'mono', 'portrait'],
    ['retro-05', '카세트 데크 60', '#ede4d0', '#241e18', '#e85d1a', 'cassette60', 'tapedeck', 'tapedeck', 'mono', 'portrait'],
    ['retro-06', '추억의 호외신문', '#ebe2cf', '#1c1a17', '#8f2b22', 'newsprint', 'newspaper', 'newspaper', 'serif', 'portrait']
  ],
  sentimental: [
    ['sentimental-02', '달빛 편지지', '#453759', '#fff6f0', '#eac9ff', 'linen', 'print', 'capsule', 'serif', 'feature'],
    ['sentimental-03', '새벽의 파형', '#142641', '#edf7ff', '#94cef9', 'waves', 'orbit', 'rail', 'mono', 'split']
  ],
  nature: [
    ['nature-02', '온실 일기', '#173c33', '#f5ffe9', '#b5f4a4', 'canopy', 'arch', 'capsule', 'serif', 'feature'],
    ['nature-03', '모래와 물결', '#26424c', '#fff6dd', '#b7e9ff', 'waves', 'print', 'rail', 'grotesk', 'split'],
    ['nature-04', '바다의 윤슬', '#193950', '#f1fcff', '#c5e5ef', 'nacre', 'shell', 'tide', 'serif', 'portrait'],
    ['nature-05', '사색의 정원', '#eee0c3', '#37271c', '#795536', 'herbarium', 'botanical', 'bronze', 'serif', 'portrait']
  ],
  future: [
    ['future-02', '오비탈 스테이션', '#171633', '#f5f0ff', '#c99bff', 'orbit', 'orbit', 'deck', 'mono', 'feature'],
    ['future-03', '시그널 랩', '#082e34', '#e4fff8', '#78ffe0', 'grid', 'edge', 'rail', 'grotesk', 'split'],
    ['future-04', '사이버핑크의 밤', '#100f24', '#f7eeff', '#66f5ff', 'cyberpink', 'octagon', 'neon', 'grotesk', 'portrait'],
    ['future-05', '화염', '#1a0605', '#fff4e6', '#ff5722', 'stonewall', 'harness', 'stonewall', 'serif', 'portrait'],
    ['future-06', '염화', '#051024', '#eaf6ff', '#38bdf8', 'ichimatsu', 'tsuba', 'ichimatsu', 'serif', 'portrait']
  ],
  romance: [
    ['romance-02', '리본에 묶은 편지', '#642d42', '#fff3ef', '#ffbfcc', 'linen', 'print', 'capsule', 'serif', 'split'],
    ['romance-03', '자정의 무도회', '#3d2548', '#fff5fb', '#fac1de', 'orbit', 'arch', 'deck', 'serif', 'feature']
  ],
  minimal: [
    ['minimal-02', '한 줄의 여백', '#e5e8e6', '#202922', '#345641', 'grid', 'edge', 'rail', 'mono', 'split'],
    ['minimal-03', '빛의 균형', '#253747', '#f1f7fc', '#abd8ec', 'halftone', 'orbit', 'capsule', 'grotesk', 'feature'],
    ['minimal-04', '모노리스 건축', '#ded8d0', '#171616', '#a60d28', 'concrete', 'monolith', 'metal', 'grotesk', 'portrait']
  ],
  classic: [
    ['classic-02', '오페라 박스', '#391726', '#fff4d7', '#ffd28a', 'marquee', 'arch', 'deck', 'serif', 'feature'],
    ['classic-03', '백자 살롱', '#f0eadb', '#2b2420', '#72473e', 'linen', 'edge', 'rail', 'grotesk', 'split'],
    ['classic-04', '한옥의 사계', '#f7efdd', '#34291f', '#9d362b', 'hanji', 'lattice', 'ink', 'serif', 'portrait'],
    ['classic-05', '유리 온실', '#102b23', '#fff1cb', '#e5bd76', 'greenhouse', 'stainedglass', 'jewel', 'serif', 'portrait'],
    ['classic-06', '파리지앵 아틀리에', '#f4efe6', '#1a1816', '#b38b4d', 'parisian', 'parisian', 'parisian', 'serif', 'portrait'],
    ['classic-07', '피렌체 벨벳 리본', '#132a1e', '#f8eed6', '#d4af5a', 'florentine', 'heritageweb', 'florentine', 'serif', 'portrait'],
    ['classic-08', '빈티지 트렁크', '#2a1c14', '#f6ead5', '#d3a15c', 'trunk', 'leathertrunk', 'trunk', 'serif', 'portrait']
  ],
  art: [
    ['art-02', '콜라주 아틀리에', '#45316a', '#fff5e6', '#ffca80', 'collage', 'print', 'deck', 'grotesk', 'split'],
    ['art-03', '몽상의 창', '#31384f', '#ffeffe', '#e8aef8', 'orbit', 'arch', 'capsule', 'serif', 'feature'],
    ['art-04', '종이 인형의 꿈', '#f6c8ce', '#522a2e', '#8b3e48', 'papercut', 'stamp', 'ribbon', 'serif', 'portrait']
  ],
  travel: [
    ['travel-02', '차창 너머 지도', '#244b4d', '#fcf8dc', '#b9e9bd', 'grid', 'edge', 'rail', 'mono', 'split'],
    ['travel-03', '해안 우체국', '#254157', '#fff6e5', '#ffce9d', 'waves', 'print', 'capsule', 'serif', 'feature']
  ],
  season: [
    ['season-02', '초여름 소풍', '#32452e', '#fffbe5', '#e7f783', 'canopy', 'orbit', 'deck', 'grotesk', 'split'],
    ['season-03', '첫눈 극장', '#263b63', '#eff6ff', '#a5d9ff', 'halftone', 'arch', 'rail', 'serif', 'feature'],
    ['season-04', '겨울의 스노우볼', '#dcebf5', '#19364b', '#806332', 'snowfall', 'snowglobe', 'winter', 'serif', 'portrait'],
    ['season-05', '할로윈', '#1b111c', '#fff4e2', '#ff7b1c', 'halloween', 'pumpkin', 'halloween', 'grotesk', 'portrait']
  ]
};

for (const category of studioThemeData) {
  for (const [id, name, baseColor, textColor, accentColor, pattern, frame, player, font, layout] of studioThemeAdditions[category.id] || []) {
    // The original quantity-expansion variants remain renderable for saved albums and drafts.
    const archived = /-0[23]$/.test(id);
    category.designs.push({ id, name, baseColor, textColor, accentColor, archived, appearance: { pattern, frame, player, font, layout } });
  }
}
globalThis.nfcStudioThemeData = studioThemeData;
