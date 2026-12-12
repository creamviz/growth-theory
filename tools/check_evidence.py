"""证据库自动校验：python3 tools/check_evidence.py
1. 正文引用的 [Exx] 都在 evidence.csv 里
2. 库里的条目是否被引用（未引用只提示）
3. 每章正文是否有足够证据点（每 1000 汉字至少 1 个，方法章和阶段章）
4. 方法章、阶段章是否有「3 分钟版」
发现问题时退出码为 1。"""
import csv, glob, re, sys, os, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ev = {r['id']: r for r in csv.DictReader(open(os.path.join(root, 'evidence.csv'), encoding='utf-8-sig'))}
used, bad, warn = {}, [], []
for f in sorted(glob.glob(os.path.join(root, 'book/chapters/*.md'))):
    t = open(f, encoding='utf-8').read(); name = os.path.basename(f)
    ids = re.findall(r'\[(E\d{2,3})\]', t)
    for i in ids:
        used.setdefault(i, set()).add(name[:2])
        if i not in ev: bad.append(f'{name}: 引用了不存在的 {i}')
    n = int(name[:2]); cjk = len(re.findall(r'[一-鿿]', t))
    if 3 <= n <= 19:
        if '```quick' not in t: bad.append(f'{name}: 缺少「3 分钟版」')
        if cjk and len(ids) * 1000 / cjk < 1: warn.append(f'{name}: 证据密度 {len(ids)}/{cjk} 字，低于每千字 1 个')
unused = sorted(set(ev) - set(used))
grades = {}
for r in ev.values(): grades[r['grade']] = grades.get(r['grade'], 0) + 1
deep = sum(1 for r in ev.values() if ('全文' in r.get('read_depth', '') and '未读' not in r.get('read_depth', '')) or '官方原文' in r.get('read_depth', ''))
print(f'证据 {len(ev)} 条，等级 {grades}，读过全文/原文 {deep} 条')
print('未被正文引用：', ', '.join(unused) or '无')
for w in warn: print('提示：', w)
for b in bad: print('错误：', b)
sys.exit(1 if bad else 0)
