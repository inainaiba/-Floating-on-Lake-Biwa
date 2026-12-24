"""src/ と build.py の中身から決まる印。

build.py が組み立てのたびに check/now/build.stamp へ書き、tools/check.py（撮影の道具の共通の入口 serve）が今の中身と比べる。
違っていれば、組み立てに失敗したか忘れていて、前の版を撮ろうとしている。
"""
import hashlib


def stamp(root):
    h = hashlib.sha1()
    for f in sorted([*(root / 'src').rglob('*'), root / 'build.py']):
        if f.is_file() and f.suffix != '.md':  # DEPENDENCIES.md は組み立てが書く
            h.update(f.name.encode() + f.read_bytes())
    return h.hexdigest()
