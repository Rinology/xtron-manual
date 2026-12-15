import Papa from 'papaparse';
import React from 'react';
// Lucide 아이콘을 동적으로 렌더링하기 위한 매핑용
import * as Icons from 'lucide-react';

const CACHE_PREFIX = 'xtron_sheet_cache_';

// 실서버(Production) 여부 판별 헬퍼
function isLiveEnvironment() {
  return (
    (typeof window !== 'undefined' && window.location.hostname.includes('xtron-guide.kr')) ||
    (typeof __VERCEL_ENV__ !== 'undefined' && __VERCEL_ENV__ === 'production') ||
    (typeof __GIT_BRANCH__ !== 'undefined' && __GIT_BRANCH__ === 'main')
  );
}

// 실서버는 5분(300,000ms) 캐시 적용, 로컬 및 테스트(브랜치) 환경은 0ms(실시간 반영)
const LIVE_CACHE_EXPIRATION_MS = 1000 * 60 * 5;

async function fetchWithCache(url) {
  const cacheKey = CACHE_PREFIX + url;
  const expirationMs = isLiveEnvironment() ? LIVE_CACHE_EXPIRATION_MS : 0;
  
  // 1. 캐시 확인 (실서버 5분 캐시 유효 시 네트워크 요청 생략)
  if (expirationMs > 0) {
    try {
      const cachedItem = sessionStorage.getItem(cacheKey);
      if (cachedItem) {
        const { timestamp, data } = JSON.parse(cachedItem);
        if (Date.now() - timestamp < expirationMs) {
          return data; // 캐시된 CSV 텍스트 반환
        }
      }
    } catch (e) {
      console.warn("Session storage read failed", e);
    }
  }

  // 2. 캐시가 없거나 만료된 경우 네트워크 요청
  const response = await fetch(url);
  if (!response.ok) throw new Error("Network response was not ok");
  const csvText = await response.text();

  // 3. 캐시에 저장
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({
      timestamp: Date.now(),
      data: csvText
    }));
  } catch (e) {
    console.warn("Session storage write failed", e);
  }

  return csvText;
}

// Pinned 순서 값 파싱 헬퍼 (1~10 등 숫자는 해당 숫자 반환, TRUE는 99 반환, 빈칸/FALSE는 null 반환)
function parsePinnedOrder(rawVal) {
  if (rawVal === undefined || rawVal === null) return null;
  const str = String(rawVal).trim().toLowerCase();
  if (!str || str === 'false' || str === '0') return null;
  if (str === 'true') return 99;
  const num = Number(str);
  return !isNaN(num) && num > 0 ? num : null;
}

/**
 * 구글 스프레드시트 CSV 데이터를 파싱하여 guidesData 형식의 JSON으로 변환합니다.
 * 
 * 스프레드시트 구조 (열 이름):
 * CategoryID | CategoryTitle | SubCategoryID | SubCategoryTitle | ChildCategoryID | ChildCategoryTitle | ItemID | ItemTitle | IconName | Summary | MarkdownFile | YoutubeLink
 * 
 * @param {string} csvUrl 구글 스프레드시트 CSV 웹 게시 URL
 * @returns {Promise<Object>} 변환된 guidesData 구조
 */
export async function fetchGuidesFromGoogleSheet(csvUrl) {
  try {
    const csvText = await fetchWithCache(csvUrl);

    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: header => header.trim(),
        complete: (results) => {
          const data = results.data;
          const parsedCategories = [];

          const isLive = 
            window.location.hostname.includes('xtron-guide.kr') || 
            (typeof __VERCEL_ENV__ !== 'undefined' && __VERCEL_ENV__ === 'production') ||
            (typeof __GIT_BRANCH__ !== 'undefined' && __GIT_BRANCH__ === 'main');

          data.forEach((row, rowIndex) => {
            const { 
              CategoryID, CategoryTitle, 
              SubCategoryID, SubCategoryTitle, 
              ChildCategoryID, ChildCategoryTitle,
              ItemID, ItemTitle, IconName, Summary, Keywords, MarkdownFile, YoutubeLink, Pinned, Status
            } = row;

            // CategoryID, CategoryTitle, ItemTitle 중 하나라도 비어 있으면 사이드바 빈 메뉴 방지를 위해 무시
            if (!CategoryID || CategoryID.trim() === "" || !CategoryTitle || CategoryTitle.trim() === "" || !ItemTitle || ItemTitle.trim() === "") {
              return;
            }

            // Status 값이 비어있을 경우 기본값을 'branchdeploy'로 간주 (대표님 요청)
            const safeStatus = (Status || 'branchdeploy').trim().toLowerCase();

            // 0. 상태(Status) 필터링 (라이브/테스트 서버 분리)
            if (isLive) {
              if (safeStatus !== 'deploy') return; // 라이브 서버: Deploy만 노출
            } else {
              // 테스트 서버(브랜치): Deploy 및 BranchDeploy 노출
              if (safeStatus !== 'branchdeploy' && safeStatus !== 'deploy') return;
            }

            // 1. 카테고리 찾기 또는 생성
            let category = parsedCategories.find(c => c.id === CategoryID);
            if (!category) {
              category = { id: CategoryID, title: CategoryTitle, subCategories: [], items: [] };
              parsedCategories.push(category);
            }

            // 3. 아이콘 동적 렌더링 처리
            const IconComponent = Icons[IconName] || Icons.HelpCircle;

            // ItemID가 비어있더라도 사이드바 클릭 시 메인화면(null)으로 가지 않고 '존재하지 않는 마법서' 안내 화면으로 이동하도록 고유 폴백 ID 부여
            const safeItemId = ItemID && String(ItemID).trim() !== ""
              ? String(ItemID).trim()
              : `unlinked-${CategoryID || 'cat'}-${rowIndex}`;

            const newItem = {
              id: safeItemId,
              title: ItemTitle,
              icon: <IconComponent size={18} />,
              summary: Summary ? Summary.split('|').map(s => s.trim()) : [], // | 문자로 줄바꿈 분리
              keywords: Keywords ? String(Keywords).trim() : '',
              markdownFile: MarkdownFile ? String(MarkdownFile).trim() : '',
              youtubeLink: YoutubeLink,
              pinned: parsePinnedOrder(Pinned)
            };

            // 2. 서브카테고리 존재 여부에 따른 분기 처리
            if (!SubCategoryID || SubCategoryID.trim() === "") {
              // 서브카테고리가 없으면 카테고리 직속 아이템으로 추가
              category.items.push(newItem);
            } else {
              // 서브카테고리가 있으면 서브카테고리 찾기 또는 생성
              let subCategory = category.subCategories.find(sc => sc.id === SubCategoryID);
              if (!subCategory) {
                subCategory = { id: SubCategoryID, title: SubCategoryTitle, items: [], childCategories: [] };
                category.subCategories.push(subCategory);
              }

              // 4. 소분류(ChildCategory) 존재 여부에 따른 아이템 추가
              if (ChildCategoryID && ChildCategoryID.trim() !== "") {
                let childCategory = subCategory.childCategories.find(cc => cc.id === ChildCategoryID);
                if (!childCategory) {
                  childCategory = { id: ChildCategoryID, title: ChildCategoryTitle, items: [] };
                  subCategory.childCategories.push(childCategory);
                }
                childCategory.items.push(newItem);
              } else {
                subCategory.items.push(newItem);
              }
            }
          });

          resolve({ categories: parsedCategories });
        },
        error: (err) => {
          reject(err);
        }
      });
    });
  } catch (error) {
    console.error("Failed to fetch Google Sheets CSV:", error);
    return null;
  }
}

/**
 * 자가진단 마법사(Wizard) 구글 스프레드시트 CSV 데이터를 파싱하여 WIZARD_FLOW 형식의 JSON으로 변환합니다.
 * 
 * @param {string} csvUrl 구글 스프레드시트 CSV 웹 게시 URL (WizardFlow 탭)
 * @returns {Promise<Object>} 변환된 wizardFlow 구조
 */
export async function fetchWizardFromGoogleSheet(csvUrl) {
  try {
    if (!csvUrl) return null;
    
    const csvText = await fetchWithCache(csvUrl);

    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: header => header.trim(),
        complete: (results) => {
          const data = results.data;
          const wizardFlow = {};

          const isLive = 
            window.location.hostname.includes('xtron-guide.kr') || 
            (typeof __VERCEL_ENV__ !== 'undefined' && __VERCEL_ENV__ === 'production') ||
            (typeof __GIT_BRANCH__ !== 'undefined' && __GIT_BRANCH__ === 'main');

          data.forEach(row => {
            const { 
              RowID, NodeID, Question, OptionLabel, NextNodeID, ResultItemID, Keywords, Status, ImageURL 
            } = row;

            // ID나 라벨이 없는 완전히 비정상적인 빈 행은 무시
            if ((!NodeID || NodeID.trim() === "") && (!OptionLabel || OptionLabel.trim() === "")) {
              return;
            }

            // Status 값이 비어있을 경우 기본값을 'branchdeploy'로 간주 (대표님 요청)
            const safeStatus = (Status || 'branchdeploy').trim().toLowerCase();

            // 상태(Status) 필터링 (라이브/테스트 서버 분리)
            if (isLive) {
              if (safeStatus !== 'deploy') return; // 라이브 서버: Deploy만 노출
            } else {
              // 테스트 서버(브랜치): Deploy 및 BranchDeploy 노출
              if (safeStatus !== 'branchdeploy' && safeStatus !== 'deploy') return;
            }

            const cleanNodeId = NodeID ? NodeID.trim() : '';
            if (!cleanNodeId) return; // NodeID가 없으면 무시

            const rawImg = ImageURL ? ImageURL.trim() : '';
            const cdnBase = (import.meta.env.VITE_CDN_URL || 'https://cdn.xtron-guide.kr').replace(/\/+$/, '');
            let resolvedImg = '';
            if (rawImg) {
              if (/^https?:\/\//i.test(rawImg)) {
                resolvedImg = rawImg;
              } else {
                let cleanImgPath = rawImg.replace(/^\/+/, '');
                if (cleanImgPath.startsWith('project/xtron-guide/')) {
                  cleanImgPath = cleanImgPath.replace(/^project\/xtron-guide\//, 'xtron-guide/');
                } else if (cleanImgPath.startsWith('project/')) {
                  cleanImgPath = cleanImgPath.replace(/^project\//, 'xtron-guide/');
                }
                resolvedImg = `${cdnBase}/${cleanImgPath}`;
              }
            }

            // Node 초기화
            if (!wizardFlow[cleanNodeId]) {
              wizardFlow[cleanNodeId] = {
                question: Question ? Question.trim() : '',
                imageUrl: resolvedImg,
                options: []
              };
            } else {
              if (!wizardFlow[cleanNodeId].question && Question) {
                wizardFlow[cleanNodeId].question = Question.trim();
              }
              if (!wizardFlow[cleanNodeId].imageUrl && resolvedImg) {
                wizardFlow[cleanNodeId].imageUrl = resolvedImg;
              }
            }

            // Option 추가
            const option = { 
              label: OptionLabel ? OptionLabel.trim() : '',
              keywords: Keywords ? Keywords.trim() : '' 
            };
            if (NextNodeID && NextNodeID.trim()) option.next = NextNodeID.trim();
            if (ResultItemID && ResultItemID.trim()) option.result = ResultItemID.trim();
            if (resolvedImg) option.imageUrl = resolvedImg;

            wizardFlow[cleanNodeId].options.push(option);
          });

          resolve(wizardFlow);
        },
        error: (err) => {
          reject(err);
        }
      });
    });
  } catch (error) {
    console.error("Failed to fetch Wizard Google Sheets CSV:", error);
    return null;
  }
}

/**
 * 자주 묻는 질문(FAQ) 구글 스프레드시트 CSV 데이터를 파싱하여 FAQ 배열로 변환합니다.
 * 
 * 스프레드시트 구조 (열 이름):
 * FAQ_ID | Category | Question | Answer | Keywords | RelatedItemID | Pinned | Status
 * 
 * @param {string} csvUrl 구글 스프레드시트 CSV 웹 게시 URL (FAQ 3번 탭)
 * @returns {Promise<Array>} 변환된 FAQ 아이템 배열
 */
export async function fetchFaqFromGoogleSheet(csvUrl) {
  try {
    if (!csvUrl) return [];

    const csvText = await fetchWithCache(csvUrl);

    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: header => header.trim(),
        complete: (results) => {
          const data = results.data;
          const faqList = [];

          const isLive = 
            window.location.hostname.includes('xtron-guide.kr') || 
            (typeof __VERCEL_ENV__ !== 'undefined' && __VERCEL_ENV__ === 'production') ||
            (typeof __GIT_BRANCH__ !== 'undefined' && __GIT_BRANCH__ === 'main');

          data.forEach((row, index) => {
            const {
              FAQ_ID, Category, Question, Answer, Keywords, RelatedItemID, Pinned, Status
            } = row;

            // Question과 Answer가 모두 없는 빈 행은 무시
            if ((!Question || Question.trim() === "") && (!Answer || Answer.trim() === "")) {
              return;
            }

            // Status 값이 비어있을 경우 기본값을 'branchdeploy'로 간주
            const safeStatus = (Status || 'branchdeploy').trim().toLowerCase();

            // 상태(Status) 필터링 (라이브/테스트 서버 분리)
            if (isLive) {
              if (safeStatus !== 'deploy') return; // 라이브 서버: Deploy만 노출
            } else {
              // 테스트 서버(브랜치): Deploy 및 BranchDeploy 노출
              if (safeStatus !== 'branchdeploy' && safeStatus !== 'deploy') return;
            }

            const cleanId = (FAQ_ID && FAQ_ID.trim() !== "") ? FAQ_ID.trim() : `FAQ-${index + 1}`;
            const pinnedOrder = parsePinnedOrder(Pinned);

            faqList.push({
              id: cleanId,
              category: (Category && Category.trim() !== "") ? Category.trim() : '일반',
              question: Question ? Question.trim() : '',
              answer: Answer ? Answer.trim() : '',
              keywords: Keywords ? Keywords.trim() : '',
              relatedItemId: RelatedItemID ? RelatedItemID.trim() : '',
              relatedItemIds: RelatedItemID ? String(RelatedItemID).split(',').map(s => s.trim()).filter(Boolean) : [],
              pinned: pinnedOrder
            });
          });

          resolve(faqList);
        },
        error: (err) => {
          reject(err);
        }
      });
    });
  } catch (error) {
    console.error("Failed to fetch FAQ Google Sheets CSV:", error);
    return [];
  }
}

/**
 * 연동 테스트 사용 예시 (이 함수를 App.jsx 나 최상위 컴포넌트의 useEffect 에서 호출하세요)
 */
export async function testSheetIntegration() {
  // 사용방법:
  // 1. 구글 스프레드시트 작성 후 [파일] -> [공유] -> [웹에 게시] -> [CSV] 형식으로 링크 복사
  // 2. 아래 링크에 붙여넣기
  const SAMPLE_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTXXX_YOUR_CSV_URL_XXX/pub?output=csv";
  
  /* 주석 해제 후 테스트
  const newData = await fetchGuidesFromGoogleSheet(SAMPLE_CSV_URL);
  if (newData) {
    console.log("Google Sheets Data successfully loaded!", newData);
    // 이 newData를 상태(State)에 저장하여 기존 guidesData 대신 사용하면 됩니다.
  }
  */
}
