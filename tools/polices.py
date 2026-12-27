#!/usr/bin/env python3
"""Les polices des thèmes, réduites aux signes utiles : src/themes/polices/*.woff2

  pip install fonttools brotli && python3 tools/polices.py

À relancer quand une leçon apporte un kanji absent de tools/signes.txt : l'y ajouter d'abord. Un signe absent
s'affiche quand même, avec la police du téléphone. Les polices d'origine viennent de Fontsource (licence OFL,
voir public/licence-police.txt), par npm, dans un dossier temporaire.
"""
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/themes/polices'
span = lambda a, b: ''.join(map(chr, range(a, b)))
LATIN = span(0x20, 0x7f) + span(0xa0, 0x100) + 'Œœ’‘“”«»–—…•→←×\u202f'
KANA = span(0x3000, 0x3003) + span(0x3041, 0x3097) + span(0x30a1, 0x30fd) + '「」『』（）！？：／＿ー・～〜％々〆'
KANJI = ''.join((ROOT / 'tools/signes.txt').read_text('utf-8').split())
# paquet npm, version, fichier d'origine, nom de sortie, signes gardés
FONTS = [
    ('@fontsource/shippori-mincho', '6.0.0', 'shippori-mincho-japanese-600-normal', 'shippori-600', KANA + KANJI),
    ('@fontsource/shippori-mincho', '6.0.0', 'shippori-mincho-latin-600-normal', 'shippori-600-latin', LATIN),
    ('@fontsource-variable/figtree', '6.0.0', 'figtree-latin-wght-normal', 'figtree', LATIN),
    ('@fontsource/zen-maru-gothic', '6.0.0', 'zen-maru-gothic-japanese-500-normal', 'zen-maru-500', KANA + KANJI),
    ('@fontsource/zen-maru-gothic', '6.0.0', 'zen-maru-gothic-latin-500-normal', 'zen-maru-500-latin', LATIN),
    ('@fontsource/zen-maru-gothic', '6.0.0', 'zen-maru-gothic-latin-700-normal', 'zen-maru-700-latin', LATIN),
]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        def fetch(name: str) -> None:
            package, version = name.rsplit(' ', 1)
            to = pathlib.Path(tmp, package.replace('/', '-')); to.mkdir()
            tgz = subprocess.run(['npm', 'pack', '--silent', f'{package}@{version}'], cwd=to, check=True, capture_output=True, text=True).stdout.split()[-1]
            subprocess.run(['tar', '-xzf', tgz], cwd=to, check=True)

        def shrink(font: tuple[str, str, str, str, str]) -> str:
            package, _, source, name, signs = font
            signs_file = pathlib.Path(tmp, f'{name}.txt'); signs_file.write_text(signs, 'utf-8')
            out = OUT / f'{name}.woff2'
            subprocess.run([sys.executable, '-m', 'fontTools.subset', str(pathlib.Path(tmp, package.replace('/', '-'), 'package/files', f'{source}.woff2')), f'--text-file={signs_file}',
                            '--flavor=woff2', f'--output-file={out}', '--no-hinting', '--layout-features=kern', '--drop-tables+=GSUB,GDEF,BASE'], check=True)
            return f'{name} {out.stat().st_size / 1024:.0f} Ko'

        with ThreadPoolExecutor(3) as pool:
            list(pool.map(fetch, sorted({f'{p} {v}' for p, v, *_ in FONTS})))
            print(*pool.map(shrink, FONTS), sep='\n')


main()
