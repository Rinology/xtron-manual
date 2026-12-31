import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Wrench } from 'lucide-react';
import { guidesData as fallbackData, allGuideItems as fallbackItems } from '../data/guides';
import { fetchGuidesFromGoogleSheet, fetchWizardFromGoogleSheet, fetchFaqFromGoogleSheet } from '../utils/googleSheetsCMS';

const GuideContext = createContext();

const BOLT_TORQUE_GUIDE_ITEM = {
  id: 'bolt-torque',
  title: '부품별 나사 토크 표준표',
  icon: <Wrench size={18} />,
  summary: ['부품별 볼트·너트 규격(M5~M12, 인치) 및 권장 조임 토크(Nm) 기준'],
  keywords: '토크, 나사, 볼트, 너트, M5, M6, M8, M10, M12, 9/16, 3/8, Nm, 액슬, 크랭크, 페달, 캘리퍼, 로터, 킥스탠드, 풀림방지제',
  markdownFile: 'basic/bolt-torque.md',
};

function hasBoltTorqueItem(categories) {
  for (const cat of categories || []) {
    if ((cat.items || []).some((item) => item.id === 'bolt-torque' || String(item.markdownFile || '').endsWith('bolt-torque.md'))) {
      return true;
    }
    for (const sub of cat.subCategories || []) {
      if ((sub.items || []).some((item) => item.id === 'bolt-torque' || String(item.markdownFile || '').endsWith('bolt-torque.md'))) {
        return true;
      }
      for (const child of sub.childCategories || []) {
        if ((child.items || []).some((item) => item.id === 'bolt-torque' || String(item.markdownFile || '').endsWith('bolt-torque.md'))) {
          return true;
        }
      }
    }
  }
  return false;
}

function insertAfterMaintenanceCycle(items) {
  const idx = items.findIndex((item) => item.id === 'maintenance-cycle' || String(item.markdownFile || '').endsWith('maintenance-cycle.md'));
  if (idx === -1) return { items, inserted: false };
  const next = [...items];
  next.splice(idx + 1, 0, BOLT_TORQUE_GUIDE_ITEM);
  return { items: next, inserted: true };
}

function ensureBoltTorqueGuide(data) {
  if (!data || !Array.isArray(data.categories) || data.categories.length === 0) return data;
  if (hasBoltTorqueItem(data.categories)) return data;

  let inserted = false;
  const nextCategories = data.categories.map((cat) => {
    let nextItems = cat.items ? [...cat.items] : [];
    if (!inserted && nextItems.length > 0) {
      const res = insertAfterMaintenanceCycle(nextItems);
      nextItems = res.items;
      inserted = res.inserted;
    }

    const nextSubCategories = cat.subCategories
      ? cat.subCategories.map((sub) => {
          let subItems = sub.items ? [...sub.items] : [];
          if (!inserted && subItems.length > 0) {
            const res = insertAfterMaintenanceCycle(subItems);
            subItems = res.items;
            inserted = res.inserted;
          }
          const nextChildCategories = sub.childCategories
            ? sub.childCategories.map((child) => {
                let childItems = child.items ? [...child.items] : [];
                if (!inserted && childItems.length > 0) {
                  const res = insertAfterMaintenanceCycle(childItems);
                  childItems = res.items;
                  inserted = res.inserted;
                }
                return { ...child, items: childItems };
              })
            : sub.childCategories;
          return { ...sub, items: subItems, childCategories: nextChildCategories };
        })
      : cat.subCategories;

    return { ...cat, items: nextItems, subCategories: nextSubCategories };
  });

  if (!inserted) {
    const basicIdx = Math.max(
      0,
      nextCategories.findIndex((cat) => cat.id === 'basic')
    );
    const targetCat = nextCategories[basicIdx];
    if (targetCat.subCategories && targetCat.subCategories.length > 0) {
      const firstSub = targetCat.subCategories[0];
      targetCat.subCategories[0] = {
        ...firstSub,
        items: [...(firstSub.items || []), BOLT_TORQUE_GUIDE_ITEM],
      };
    } else {
      nextCategories[basicIdx] = {
        ...targetCat,
        items: [...(targetCat.items || []), BOLT_TORQUE_GUIDE_ITEM],
      };
    }
  }

  return { ...data, categories: nextCategories };
}

function flattenCategoriesToItems(categories) {
  return categories.reduce((acc, cat) => {
    let catItems = cat.items ? [...cat.items] : [];

    if (cat.subCategories) {
      const subItems = cat.subCategories.reduce((subAcc, subCat) => {
        let items = subCat.items ? [...subCat.items] : [];
        if (subCat.childCategories) {
          subCat.childCategories.forEach(childCat => {
            if (childCat.items) {
              items = [...items, ...childCat.items];
            }
          });
        }
        return [...subAcc, ...items];
      }, []);
      catItems = [...catItems, ...subItems];
    }
    return [...acc, ...catItems];
  }, []);
}

const initialGuidesData = ensureBoltTorqueGuide(fallbackData);
const initialAllGuideItems = initialGuidesData?.categories
  ? flattenCategoriesToItems(initialGuidesData.categories)
  : fallbackItems;

export function GuideProvider({ children }) {
  const [guidesData, setGuidesData] = useState(initialGuidesData);
  const [allGuideItems, setAllGuideItems] = useState(initialAllGuideItems);
  const [wizardFlow, setWizardFlow] = useState(null);
  const [faqItems, setFaqItems] = useState([]);
  const [isWizardLoading, setIsWizardLoading] = useState(true);
  const [isGuidesLoading, setIsGuidesLoading] = useState(true);
  const [isFaqLoading, setIsFaqLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadCMS() {
      const baseUrl = import.meta.env.VITE_SHEETS_URL;
      const wizardBaseUrl = import.meta.env.VITE_WIZARD_SHEETS_URL;
      const faqBaseUrl = import.meta.env.VITE_FAQ_SHEETS_URL;

      // 1번(매뉴얼), 2번(마법사), 3번(FAQ) 탭을 동시에 병렬 로드한 뒤 단일 배치(Batch)로 상태를 일괄 반영하여 다단계 리렌더링 깜빡임 방지
      const [remoteGuidesResult, remoteWizardResult, remoteFaqResult] = await Promise.all([
        baseUrl ? fetchGuidesFromGoogleSheet(baseUrl).catch(() => null) : Promise.resolve(null),
        wizardBaseUrl ? fetchWizardFromGoogleSheet(wizardBaseUrl).catch(() => null) : Promise.resolve(null),
        faqBaseUrl ? fetchFaqFromGoogleSheet(faqBaseUrl).catch(() => null) : Promise.resolve(null),
      ]);

      if (!isMounted) return;

      if (remoteGuidesResult && remoteGuidesResult.categories && remoteGuidesResult.categories.length > 0) {
        const normalizedGuides = ensureBoltTorqueGuide(remoteGuidesResult);
        setGuidesData(normalizedGuides);
        setAllGuideItems(flattenCategoriesToItems(normalizedGuides.categories));
      }
      if (remoteWizardResult && Object.keys(remoteWizardResult).length > 0) {
        setWizardFlow(remoteWizardResult);
      }
      if (remoteFaqResult && Array.isArray(remoteFaqResult)) {
        setFaqItems(remoteFaqResult);
      }

      setIsGuidesLoading(false);
      setIsWizardLoading(false);
      setIsFaqLoading(false);
    }
    loadCMS();
    return () => {
      isMounted = false;
    };
  }, []);

  const contextValue = useMemo(() => ({
    guidesData,
    allGuideItems,
    wizardFlow,
    faqItems,
    isWizardLoading,
    isGuidesLoading,
    isFaqLoading
  }), [guidesData, allGuideItems, wizardFlow, faqItems, isWizardLoading, isGuidesLoading, isFaqLoading]);

  return (
    <GuideContext.Provider value={contextValue}>
      {children}
    </GuideContext.Provider>
  );
}

export function useGuides() {
  return useContext(GuideContext);
}
