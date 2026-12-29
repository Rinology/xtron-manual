#!/usr/bin/env python3
"""
자가진단 봇(자가진단봇 시트) 무결성 자동 검증 스크립트.
사용법:
  python scripts/validate_wizard_sheet.py <AS_manual.xlsx 경로>

검증 항목:
  1. 고아 노드 (start에서 도달 불가한 NodeID)
  2. 깨진 NextNodeID (존재하지 않는 NodeID 참조)
  3. 미연결 ResultItemID (AS-manual ItemID 또는 FAQ_ID에 없는 값 / 결과생성대기중)
  4. 빈 Status 행
  5. AS-manual 고객용 완성 문서 중 자가진단봇에 미연결된 항목
"""

import sys
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict

NS = {
    'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}

# 자가진단 봇 연결 대상에서 제외되는 비고객/내부/테스트 전용 ItemID
EXCLUDED_MANUAL_IDS = {
    'guide',                # 관리자페이지
    'store-assembly',       # 대리점용 출고 조립 설명서 (Hold)
    'lcd-interactive-test', # 테스트 페이지
}

EXCLUDED_CATEGORIES = {
    'admin',
    'dealer-guide',
}


def col_to_idx(col_str: str) -> int:
    idx = 0
    for c in col_str:
        idx = idx * 26 + (ord(c.upper()) - ord('A') + 1)
    return idx - 1


def read_xlsx(path: str):
    sheets = {}
    with zipfile.ZipFile(path, 'r') as z:
        sst = []
        if 'xl/sharedStrings.xml' in z.namelist():
            root = ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root.findall('main:si', NS):
                sst.append(
                    ''.join(
                        t.text or ''
                        for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')
                    )
                )
        wb = ET.fromstring(z.read('xl/workbook.xml'))
        rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
        rid_to_target = {rel.attrib['Id']: rel.attrib['Target'] for rel in rels}

        for sheet in wb.findall('.//main:sheet', NS):
            name = sheet.attrib['name']
            rid = sheet.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']
            target = rid_to_target[rid]
            if not target.startswith('xl/'):
                target = 'xl/' + target.lstrip('/')
            ws = ET.fromstring(z.read(target))
            rows = []
            for row_el in ws.findall('.//main:sheetData/main:row', NS):
                r_num = int(row_el.attrib.get('r', 0))
                row_dict = {}
                max_c = -1
                for c_el in row_el.findall('main:c', NS):
                    ref = c_el.attrib.get('r', '')
                    m = re.match(r'([A-Z]+)(\d+)', ref)
                    if not m:
                        continue
                    c_idx = col_to_idx(m.group(1))
                    max_c = max(max_c, c_idx)
                    t = c_el.attrib.get('t', '')
                    v_el = c_el.find('main:v', NS)
                    val = ''
                    if t == 's' and v_el is not None and v_el.text is not None:
                        val = sst[int(v_el.text)]
                    elif t == 'inlineStr':
                        is_el = c_el.find('main:is', NS)
                        if is_el is not None:
                            val = ''.join(
                                el.text or ''
                                for el in is_el.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')
                            )
                    elif v_el is not None and v_el.text is not None:
                        val = v_el.text
                    row_dict[c_idx] = val
                if max_c >= 0:
                    arr = [row_dict.get(i, '') for i in range(max_c + 1)]
                    if any(str(x).strip() != '' for x in arr):
                        rows.append((r_num, arr))
            sheets[name] = rows
    return sheets


def to_dicts(rows):
    if not rows:
        return []
    headers = [h.strip() for h in rows[0][1]]
    out = []
    for r_num, arr in rows[1:]:
        d = {'_row': r_num}
        for i, h in enumerate(headers):
            if h:
                d[h] = arr[i].strip() if i < len(arr) else ''
        out.append(d)
    return out


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/validate_wizard_sheet.py <path/to/AS_manual.xlsx>")
        sys.exit(2)

    xlsx_path = sys.argv[1]
    if not os.path.exists(xlsx_path):
        print(f"Error: file not found: {xlsx_path}")
        sys.exit(2)

    sheets = read_xlsx(xlsx_path)
    bot = to_dicts(sheets.get('자가진단봇', []))
    as_manual = to_dicts(sheets.get('AS-manual', []))
    faq = to_dicts(sheets.get('FAQ', []))

    nodes = defaultdict(list)
    for r in bot:
        nid = r.get('NodeID', '')
        if nid:
            nodes[nid].append(r)

    # 1. Broken NextNodeID
    broken_next = []
    for nid, rows in nodes.items():
        for r in rows:
            nxt = r.get('NextNodeID', '')
            if nxt and nxt not in nodes:
                broken_next.append((r['_row'], nid, nxt, r.get('OptionLabel', '')))

    # 2. Orphan nodes (unreachable from start)
    visited = set()
    queue = ['start']
    while queue:
        cur = queue.pop(0)
        if cur in visited or cur not in nodes:
            continue
        visited.add(cur)
        for r in nodes[cur]:
            nxt = r.get('NextNodeID', '')
            if nxt and nxt not in visited:
                queue.append(nxt)
    orphans = [nid for nid in nodes if nid not in visited]

    # 3. Missing / invalid ResultItemID
    manual_ids = {r.get('ItemID', '') for r in as_manual if r.get('ItemID', '')}
    faq_ids = {r.get('FAQ_ID', '').lower() for r in faq if r.get('FAQ_ID', '')}
    missing_results = []
    for r in bot:
        res = r.get('ResultItemID', '')
        opt = r.get('OptionLabel', '')
        nxt = r.get('NextNodeID', '')
        if res or (not opt and not nxt):
            if not res or res == '결과생성대기중' or (res not in manual_ids and res.lower() not in faq_ids):
                missing_results.append((r['_row'], r.get('NodeID', ''), res))

    # 4. Blank Status
    blank_status = [(r['_row'], r.get('RowID', ''), r.get('NodeID', '')) for r in bot if not r.get('Status', '')]

    # 5. Unlinked customer manuals
    referenced_ids = {r.get('ResultItemID', '') for r in bot if r.get('ResultItemID', '')}
    unlinked_manuals = []
    for r in as_manual:
        iid = r.get('ItemID', '')
        title = r.get('ItemTitle', '')
        cid = r.get('CategoryID', '')
        st = r.get('Status', '').lower()
        if not iid or not title:
            continue
        if st not in ('deploy', 'branchdeploy'):
            continue
        if iid in EXCLUDED_MANUAL_IDS or cid in EXCLUDED_CATEGORIES:
            continue
        if iid not in referenced_ids:
            unlinked_manuals.append((r['_row'], cid, iid, title, r.get('Status', '')))

    print("=== WIZARD SHEET VALIDATION REPORT ===")
    print(f"Total rows: {len(bot)} | Unique nodes: {len(nodes)}")
    print(f"1. Orphan nodes:             {len(orphans)}")
    for o in orphans:
        print(f"   - {o} (rows: {[r['_row'] for r in nodes[o]]})")
    print(f"2. Broken NextNodeID:        {len(broken_next)}")
    for b in broken_next:
        print(f"   - Row {b[0]}: {b[1]} -> {b[2]} ({b[3]})")
    print(f"3. Missing ResultItemID:     {len(missing_results)}")
    for m in missing_results:
        print(f"   - Row {m[0]}: {m[1]} -> '{m[2]}'")
    print(f"4. Blank Status rows:        {len(blank_status)}")
    for bs in blank_status:
        print(f"   - Row {bs[0]}: {bs[1]} ({bs[2]})")
    print(f"5. Unlinked customer manuals:{len(unlinked_manuals)}")
    for um in unlinked_manuals:
        print(f"   - Row {um[0]} [{um[1]}] {um[2]} ({um[3]}) [{um[4]}]")

    total_errors = len(orphans) + len(broken_next) + len(missing_results) + len(blank_status) + len(unlinked_manuals)
    print(f"\nRESULT: {'PASS (0 issues)' if total_errors == 0 else f'FAIL ({total_errors} issues)'}")
    sys.exit(0 if total_errors == 0 else 1)


if __name__ == '__main__':
    main()
