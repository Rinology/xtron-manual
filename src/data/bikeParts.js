// 제품 각도별 사진 및 부품 핀 위치와 관련 매뉴얼/AS 사례 매핑 데이터

const PART_DETAILS = {
  lcd: {
    id: 'lcd',
    number: 1,
    name: 'LCD 디스플레이 & 핸들',
    shortName: 'LCD 계기판',
    category: '조작부',
    summary: '전원 ON/OFF, PAS 어시스트 단계 조절, 주행 정보 및 라이트 제어를 담당하는 핵심 조작부입니다.',
    symptoms: [
      { text: '전원 버튼을 눌러도 화면이 켜지지 않음', guideId: 'error-power-1', actionLabel: '해결 보기' },
      { text: '주행 모드 / 도보 모드 / 크루즈 설정 방법', guideId: 'lcd-display-mode', actionLabel: '설정 보기' },
      { text: '전조등 및 계기판 백라이트 점등 방법', guideId: 'lcd-light', actionLabel: '조작 보기' },
    ],
    guides: [
      { id: 'lcd-power', fallbackTitle: '전원 켜기/끄기' },
      { id: 'lcd-pas-mode', fallbackTitle: 'PAS 단계 설정' },
      { id: 'lcd-display-mode', fallbackTitle: '화면 모드 변경' },
      { id: 'lcd-walk-mode', fallbackTitle: '도보 모드 (끌바)' },
      { id: 'lcd-cruise-mode', fallbackTitle: '크루즈 모드' },
    ],
  },
  light: {
    id: 'light',
    number: 2,
    name: '전조등 (프론트 라이트)',
    shortName: '전조등',
    category: '등화장치',
    summary: '야간 주행 시 시야를 확보하는 LED 전조등입니다. LCD 조작부의 ▲ 버튼을 길게 눌러 점등합니다.',
    symptoms: [
      { text: '전조등 켜고 끄는 방법을 모르겠음', guideId: 'lcd-light', actionLabel: '조작 보기' },
      { text: '야간 주행 시 계기판 백라이트와 함께 점등', guideId: 'lcd-light', actionLabel: '조작 보기' },
    ],
    guides: [
      { id: 'lcd-light', fallbackTitle: '전조등/백라이트 켜기' },
      { id: 'lcd-power', fallbackTitle: '전원 켜기/끄기' },
    ],
  },
  battery: {
    id: 'battery',
    number: 3,
    name: '외장형 배터리 (KTX)',
    shortName: '배터리',
    category: '전원/충전',
    summary: '프레임 중앙에 장착된 탈착식 리튬이온 배터리입니다. 열쇠 잠금 상태 및 커넥터(4핀/6핀) 확인이 중요합니다.',
    symptoms: [
      { text: '전원이 켜지지 않음 (배터리 결합·열쇠 잠금 확인)', guideId: 'error-power-1', actionLabel: '해결 보기' },
      { text: '배터리 분리·장착 및 4핀/6핀 커넥터 구분', guideId: 'battery-ktx-4pin', actionLabel: '방법 보기' },
      { text: '올바른 충전 순서 및 겨울철 장기 보관법', guideId: 'charging', actionLabel: '가이드 보기' },
    ],
    guides: [
      { id: 'error-power-1', fallbackTitle: '전원 안 켜짐 — 배터리 결합·버튼 점검' },
      { id: 'error-power-2', fallbackTitle: '전원 안 켜짐 — 완충 후 무반응·배선 점검' },
      { id: 'battery-ktx-4pin', fallbackTitle: 'KTX 배터리 탈착 (4핀)' },
      { id: 'battery-ktx-6pin', fallbackTitle: 'KTX 배터리 탈착 (6핀)' },
      { id: 'charging', fallbackTitle: '배터리 충전 방법 (공통)' },
      { id: 'battery-care', fallbackTitle: '겨울철/장기 보관법' },
    ],
  },
  brake: {
    id: 'brake',
    number: 4,
    name: '디스크 브레이크 (로터/캘리퍼)',
    shortName: '브레이크',
    category: '제동장치',
    summary: '제동 시 로터와 패드 마찰이 일어나는 부위입니다. 주행 중 쇳소리·서걱거림 등 소음 문의가 가장 많은 파트입니다.',
    symptoms: [
      { text: '브레이크 잡을 때 끼익/서걱거리는 쇳소리 발생', guideId: 'noise-inspection', actionLabel: '해결 보기' },
      { text: '주행 중 로터가 패드에 닿아 스치는 소리', guideId: 'error-brake', actionLabel: '해결 보기' },
      { text: '브레이크 길들이기 및 캘리퍼 자가 점검', guideId: 'noise-inspection', actionLabel: '점검 보기' },
    ],
    guides: [
      { id: 'noise-inspection', fallbackTitle: '브레이크 소음 점검' },
      { id: 'error-brake', fallbackTitle: '주행 중 브레이크 소음 (심화)' },
    ],
  },
  motor: {
    id: 'motor',
    number: 5,
    name: '리어 허브 모터 & 흙받이',
    shortName: '모터/흙받이',
    category: '구동부',
    summary: '뒷바퀴 중앙의 구동 모터와 주변 흙받이(펜더) 부위입니다. 진동음 발생 시 흙받이 접합부 간섭 여부를 확인합니다.',
    symptoms: [
      { text: '뒷바퀴 쪽에서 드르륵/달그락 진동 소음 발생', guideId: 'noise-fender', actionLabel: '해결 보기' },
      { text: '노면 충격 후 흙받이와 타이어 간섭음', guideId: 'noise-fender', actionLabel: '해결 보기' },
    ],
    guides: [
      { id: 'noise-fender', fallbackTitle: '모터/흙받이 진동 소음' },
    ],
  },
  tire: {
    id: 'tire',
    number: 6,
    name: '팻 타이어 (공기압)',
    shortName: '타이어',
    category: '주행부',
    summary: '노면 접지력과 승차감을 좌우하는 광폭 타이어입니다. 적정 공기압(PSI) 유지가 주행거리와 펑크 예방의 핵심입니다.',
    symptoms: [
      { text: '주행감이 무겁거나 배터리가 빨리 닳는 느낌', guideId: 'error-tire', actionLabel: '해결 보기' },
      { text: '적정 공기압(PSI) 기준 및 보충 방법', guideId: 'error-tire', actionLabel: '기준 보기' },
    ],
    guides: [
      { id: 'error-tire', fallbackTitle: '타이어 공기압 (주행감 저하)' },
    ],
  },
  pedal: {
    id: 'pedal',
    number: 7,
    name: '페달 & 킥스탠드',
    shortName: '페달/스탠드',
    category: '조립/하단부',
    summary: '초기 조립 시 좌/우(L/R) 방향 확인이 필수인 페달과 차체 거치를 위한 킥스탠드 부위입니다.',
    symptoms: [
      { text: '좌/우 페달 나사산 방향이 헷갈려 조립이 안 됨', guideId: 'pedal', actionLabel: '장착 보기' },
      { text: '킥스탠드 타입별(나사선 유/무) 장착 방법', guideId: 'kickstand-TypeA', actionLabel: '장착 보기' },
    ],
    guides: [
      { id: 'pedal', fallbackTitle: '페달 장착 방법' },
      { id: 'kickstand-TypeA', fallbackTitle: '타입A_나사선 없는 킥스탠드' },
      { id: 'kickstand-TypeB', fallbackTitle: '타입B_나사선 있는 킥스탠드' },
    ],
  },
};

const createViewParts = (pinMap) =>
  Object.entries(pinMap).map(([partId, pos]) => ({
    ...PART_DETAILS[partId],
    pos,
  }));

export const BIKE_VIEWS = [
  {
    id: 'side-overview',
    label: '우측면',
    image: '/images/xtron-city-sample.jpg',
    imageAlt: 'XTRON 전기자전거 우측면 부품 안내',
    description: '전기자전거의 각 부위 번호를 누르면 자주 발생하는 문제와 해결 매뉴얼을 바로 확인할 수 있습니다.',
    defaultPartId: 'battery',
    parts: createViewParts({
      lcd: { x: 68, y: 19 },
      light: { x: 78, y: 48 },
      battery: { x: 56, y: 50 },
      brake: { x: 83, y: 69 },
      motor: { x: 17, y: 64 },
      tire: { x: 82, y: 82 },
      pedal: { x: 50, y: 67 },
    }),
  },
  {
    id: 'front-diagonal',
    label: '대각선 (45°)',
    image: '/images/xtron-city-diagonal.jpg',
    imageAlt: 'XTRON 전기자전거 전방 45도 대각선 부품 안내',
    description: '대각선 각도에서 핸들·배터리·구동부 위치를 입체적으로 확인하고 관련 매뉴얼을 열람하세요.',
    defaultPartId: 'battery',
    parts: createViewParts({
      lcd: { x: 65, y: 13 },
      light: { x: 76, y: 52 },
      battery: { x: 52, y: 50 },
      brake: { x: 78, y: 74 },
      motor: { x: 19, y: 63 },
      tire: { x: 80, y: 88 },
      pedal: { x: 43, y: 67 },
    }),
  },
  {
    id: 'front-view',
    label: '정면',
    image: '/images/xtron-city-front.jpg',
    imageAlt: 'XTRON 전기자전거 정면 부품 안내',
    description: '정면에서 보이는 LCD 계기판, 전조등, 앞바퀴 브레이크, 타이어, 페달 관련 매뉴얼을 확인하세요.',
    defaultPartId: 'lcd',
    parts: createViewParts({
      lcd: { x: 50, y: 7 },
      light: { x: 50, y: 51 },
      brake: { x: 44, y: 71 },
      tire: { x: 50, y: 82 },
      pedal: { x: 38, y: 63 },
    }),
  },
];
