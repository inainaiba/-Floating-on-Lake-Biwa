"""手元の確認を一度に：組み立て → 速いテスト・全体点検・見た目の撮影・開始地点・ボタン、を分けて同時に走らせる。

使い方（リポジトリの直下で）
  python3 tools/local.py            すべて（全場面。4コアで約4分）
  python3 tools/local.py --quick    撮影を代表の場面だけにする（自動確認と同じ）
  python3 tools/local.py --accept   すべて通ったら、今回の撮影を新しい基準にする

・はじめに作業中のフォルダを写し、その写しの上で確かめる。待つ間に src/ を書き直しても、結果に混ざらない
・互いに関わりのない部分に分けて、コアの数に合わせて同時に走らせる（撮影は1枚のページで順に撮るので、分けない）
・画面に出すのは「まとめ」だけ。各段の出力は check/now/ の「log_….txt」に残す。撮影は check/now/、比較は check/sheet.png
・終了コードのほかに、失敗を示す行を拾って並べる（以前、出力の末尾だけを見ていて、全体点検の失敗の行を見落とした）
"""
import sys, subprocess, pathlib, re, time, os, shutil, tempfile, concurrent.futures

R = pathlib.Path(__file__).resolve().parent.parent
PY = sys.executable
NOW = R / 'check/now'

# 失敗を示す行（各道具の出力の書き方に合わせる）
BAD = [
    re.compile(r'棟中 [1-9]'),              # 全体点検：置き場所のはみ出し
    re.compile(r'★上限を超えています'),      # 全体点検：重さ
    re.compile(r'^■ ページのエラー|^ページのエラー'),
    re.compile(r'覆われたボタン [1-9]'),
    re.compile(r'[1-9]\d* 回が陸や島に近すぎ'),
    re.compile(r'湖面の検査：.*（[1-9]'),    # 見た目の確認：湖面のまっすぐな縁
    re.compile(r'Error|Traceback|見つけられません|一致しません'),
]


def copy(to):
    """確かめる物だけを写す（node_modules はつなぐだけ）"""
    for n in ('src', 'data', 'docs', 'tools', 'check'):
        shutil.copytree(R / n, to / n, ignore=shutil.ignore_patterns('now', 'sheet.png'))
    for f in R.iterdir():
        if f.is_file():
            shutil.copy(f, to / f.name)
    if (R / 'node_modules').exists():
        os.symlink(R / 'node_modules', to / 'node_modules')


def step(d, name, args):
    t0 = time.time()
    p = subprocess.run([PY, *args], cwd=d, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    (NOW / f'log_{name}.txt').write_text(p.stdout, encoding='utf8')
    bad = [x.rstrip() for x in p.stdout.splitlines() if any(b.search(x) for b in BAD)]
    ok = p.returncode == 0 and not bad
    if not ok and not bad:
        bad = p.stdout.rstrip().splitlines()[-4:]
    print(f'  {"○" if ok else "×"} {name}（{time.time() - t0:.0f}秒）', flush=True)
    return name, ok, bad


def main():
    a = sys.argv[1:]
    steps = [
        ('撮影', ['tools/check.py', '--shots', '--nobuild'] + (['--quick'] if '--quick' in a else [])),
        ('全体点検', ['tools/audit.py', '--nobuild']),
        ('速いテスト', ['tools/test.py']),
        ('ボタン', ['tools/check.py', '--tap', '--nobuild']),
        ('開始地点', ['tools/check.py', '--start', '--nobuild']),
    ]
    shutil.rmtree(NOW, ignore_errors=True)
    NOW.mkdir(parents=True)
    with tempfile.TemporaryDirectory(prefix='floating-check-') as tmp:
        d = pathlib.Path(tmp)
        copy(d)
        results = [step(d, '組み立て', ['build.py'])]
        if results[0][1]:
            with concurrent.futures.ThreadPoolExecutor(max(1, min(3, (os.cpu_count() or 2) - 1))) as ex:
                results += ex.map(lambda s: step(d, *s), steps)
        for f in (d / 'check/now').glob('*.png'):
            shutil.copy(f, NOW / f.name)
        if (d / 'check/sheet.png').exists():
            shutil.copy(d / 'check/sheet.png', R / 'check/sheet.png')
    ng = [r for r in results if not r[1]]
    print('━━ まとめ：' + ('すべて通った' if not ng else '失敗あり') + ' ━━')
    for name, _, bad in ng:
        print(f'  × {name}（詳しくは check/now/log_{name}.txt）')
        for b in bad[:10]:
            print('      ', b)
    if ng:
        sys.exit(1)
    if '--accept' in a:
        subprocess.run([PY, 'tools/check.py', '--accept'], cwd=R, check=True)


if __name__ == '__main__':
    main()
