# XTRON 3D 모델(.glb) 제작용 다각도 이미지 생성 프롬프트 가이드

나노바나나 / Google Flow 등을 활용해 제품 사진 1장으로부터 Multi-view 3D 변환(`.glb`)용 다각도 이미지를 생성할 때 사용하는 프롬프트 모음입니다.

---

## 1. 배경색(#FFFFFF)과 이미지 규격 기준

3D 변환 툴(Tripo3D, Meshy, Rodin 등)은 배경을 자동으로 제거하고 피사체만 남긴 뒤 여러 각도를 합쳐 `.glb`를 만듭니다.

* **백색(`#FFFFFF`) 배경이 좋은 이유**: 바닥 그림자나 벽면 투톤 경계가 있으면 3D 모델 하단에 덩어리가 붙거나 프레임 색이 번집니다. 순백색(또는 투명 PNG)이 가장 깔끔하게 분리됩니다.
* **주의할 점 (흰색 부품/레터링)**: 타이어 측면 레터링이나 은색·흰색 부품이 순백색 배경과 섞여 날아가는 경우가 있다면, 아주 연한 중립 회색(`#F3F4F6`) 배경을 쓰는 것도 좋은 대안입니다.
* **해상도 & 비율**: `1024×1024` ~ `2048×2048px`, `1:1` 정사각형 통일.
* **조명 & 렌즈**: 그림자 없는 균일한 스튜디오 확산광(Flat lighting), 광각 왜곡이 없는 망원(Telephoto) 느낌의 수평 눈높이 구도.

---

## 2. 작업 순서

1. **0단계(기준 이미지 정제)**를 먼저 실행해 벽/바닥/그림자가 제거된 순백색 배경 측면 이미지를 만듭니다.
2. **0단계 결과물**을 새로운 참조 이미지(Reference)로 고정한 뒤 **1~5단계**를 생성합니다.
3. 생성된 4~6장의 이미지를 Multi-view Image-to-3D 툴에 넣고 `.glb`로 추출합니다.
4. 사이트 내 `#parts-3d` 페이지(**3D 뷰어 체험 → `내 .glb 미리보기`**)에서 바로 올려서 확인합니다.
5. 최종 `.glb`는 [gltf.report](https://gltf.report) 등에서 3~5MB 이하로 압축한 뒤 Cloudflare R2(`cdn.xtron-guide.kr/models/...`)에 업로드합니다.

---

## 3. 다각도 생성 프롬프트 세트

### 0단계: 기준 이미지 정제 (원본 측면 사진 업로드 후 실행)
```text
Keep the exact electric bike from the reference image without changing any design, proportions, parts, or colors. Remove the wall, floor, and all shadows completely. Place the bike centered on a pure solid white (#FFFFFF) seamless studio background. Apply soft, flat, even studio lighting with minimal reflections and no ground shadow. Straight side-profile view at eye level, orthographic telephoto look, 1:1 square composition, product catalog photography.
```

### 1단계: 정면 (Front View, 0°)
```text
Front view (0-degree straight-on) of the exact same matte dark gray fat-tire electric bike from the reference image. Symmetrical front-facing angle showing the front fat tire width, front suspension fork, front LED headlight, fender, upright stem, flat handlebar with LCD display in the center, and black pedals on both sides. Exact same proportions and wheel size. Pure solid white (#FFFFFF) background, flat even studio lighting, no shadows, orthographic telephoto look, 1:1 square aspect ratio.
```

### 2단계: 후면 (Rear View, 180°)
```text
Rear view (180-degree straight-on from behind) of the exact same matte dark gray fat-tire electric bike from the reference image. Symmetrical rear-facing angle showing the wide rear fat tire, rear black metal luggage rack with small red taillight, rear fender, saddle from behind, and pedals on both sides. Exact same proportions and wheel size. Pure solid white (#FFFFFF) background, flat even studio lighting, no shadows, orthographic telephoto look, 1:1 square aspect ratio.
```

### 3단계: 좌측면 / 반대쪽 측면 (Left Side Profile)
```text
Exact opposite side view (left side profile, facing left) of the exact same matte dark gray fat-tire electric bike from the reference image. Keep the exact same frame geometry, black downtube battery, rear shock, 5-spoke cast wheels, fat tires, rear rack, and fenders. Show the left-side details cleanly: front and rear disc brake rotors on the hubs, left crank arm with pedal, and no chain on this side. Pure solid white (#FFFFFF) background, flat even studio lighting, no shadows, orthographic telephoto look, 1:1 square aspect ratio.
```

### 4단계: 전방 45° 대각선 (Front-Right 3/4 View) — 권장
```text
Front-right 3/4 diagonal view (45-degree angle) of the exact same matte dark gray fat-tire electric bike from the reference image, at eye-level height. Clearly showing the depth of the handlebar, LCD display, front headlight, downtube battery thickness, and frame volume. Exact same colors, 5-spoke wheels, and proportions. Pure solid white (#FFFFFF) background, flat even studio lighting, no shadows, orthographic telephoto look, 1:1 square aspect ratio.
```

### 5단계: 후방 45° 대각선 (Rear-Left 3/4 View) — 권장
```text
Rear-left 3/4 diagonal view (45-degree angle from behind) of the exact same matte dark gray fat-tire electric bike from the reference image, at eye-level height. Clearly showing the rear luggage rack width, rear hub motor, left-side disc brake rotors, saddle, and rear suspension depth. Exact same colors, 5-spoke wheels, and proportions. Pure solid white (#FFFFFF) background, flat even studio lighting, no shadows, orthographic telephoto look, 1:1 square aspect ratio.
```

---

## 4. 생성 후 체크리스트 (3D 변환 전 확인)

- [ ] 모든 각도에서 앞/뒤 바퀴 크기와 땅에 닿는 높이(Y축)가 일정한가?
- [ ] 핸들바 케이블이나 체인 등 얇은 부품이 허공에 엉키지 않고 깔끔한가?
- [ ] 배터리가 프레임 옆으로 삐져나오거나 5스포크 휠 살 개수가 달라지지 않았는가?
- [ ] 바닥 그림자나 배경 색 번짐 없이 `#FFFFFF`로 깨끗하게 분리되었는가?
