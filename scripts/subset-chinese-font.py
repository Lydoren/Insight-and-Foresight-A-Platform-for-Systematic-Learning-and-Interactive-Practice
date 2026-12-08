#!/usr/bin/env python3
"""Rebuild the site font from the full Noto Sans SC variable WOFF2.

Install fonttools[woff] (FontTools and Brotli), then run
    python scripts/subset-chinese-font.py /path/to/NotoSansSC-original.woff2
"""

import argparse
from html import unescape
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT = ROOT / 'assets/fonts/NotoSansSC-Site.woff2'
TEXT_EXTENSIONS = {'.c', '.cpp', '.css', '.csv', '.h', '.html', '.java', '.js',
                   '.json', '.md', '.mjs', '.py', '.svg', '.txt'}
UNICODE_ESCAPE = re.compile(r'\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))')
PRESET_TEXT = '拾迹计算实验室 学习图谱课外笔记 透视纹理与条件等待 按任务名筛选 UTF-8 λΣπ×÷±≥≤→∑'


def sample_texts():
    yield (ROOT / 'index.html').read_text(encoding='utf-8-sig')
    for folder in ('src', 'assets'):
        for file in sorted((ROOT / folder).rglob('*')):
            if file.is_file() and file.suffix.lower() in TEXT_EXTENSIONS:
                yield file.read_text(encoding='utf-8-sig')
    for file in sorted((ROOT / 'assets').glob('*.zip')):
        with ZipFile(file) as archive:
            for member in archive.namelist():
                if Path(member).suffix.lower() in TEXT_EXTENSIONS:
                    yield archive.read(member).decode('utf-8-sig')


def site_characters():
    points = set(range(0x20, 0x7F)) | {0xA0, 0x3000, 0xFFFD}
    points.update(map(ord, PRESET_TEXT))
    for content in sample_texts():
        points.update(ord(char) for char in unescape(content) if char.isprintable())
        for brace, short in UNICODE_ESCAPE.findall(content):
            codepoint = int(brace or short, 16)
            if codepoint <= 0x10FFFF and chr(codepoint).isprintable():
                points.add(codepoint)
    return points


def weight_axes(font):
    return [(axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue)
            for axis in font['fvar'].axes]


def outlines(font, text, weight):
    glyphs = font.getGlyphSet(location={'wght': weight})
    cmap = font.getBestCmap()
    for codepoint in sorted(set(map(ord, text))):
        glyph = glyphs[cmap[codepoint]]
        recording = DecomposingRecordingPen(glyphs)
        glyph.draw(recording)
        yield glyph.width, recording.value


def build(source, output):
    if source.resolve() == output.resolve():
        raise ValueError('The source and subset paths must be different.')
    if not output.parent.is_dir():
        raise ValueError(f'Output directory does not exist: {output.parent}')
    with TTFont(source, recalcTimestamp=False) as original:
        original_cmap = set(original.getBestCmap())
        points = site_characters()
        supported = points & original_cmap
        missing_presets = set(map(ord, PRESET_TEXT)) - original_cmap
        if missing_presets:
            raise ValueError(f'Source font does not contain preset characters: {missing_presets}')
        options = subset.Options()
        options.layout_features = ['*']
        options.name_IDs = ['*']
        options.name_languages = ['*']
        options.name_legacy = True
        options.glyph_names = True
        with TemporaryDirectory(dir=output.parent) as temporary:
            result = Path(temporary) / output.name
            with TTFont(source, recalcTimestamp=False) as reduced:
                builder = subset.Subsetter(options=options)
                builder.populate(unicodes=supported)
                builder.subset(reduced)
                reduced.flavor = 'woff2'
                reduced.save(result)
            with TTFont(result) as verified:
                if supported - verified.getBestCmap().keys():
                    raise ValueError('The subset dropped Unicode entries present in the source.')
                if weight_axes(original) != weight_axes(verified):
                    raise ValueError('The subset changed the variable weight range.')
                for weight in (100, 400, 650, 900):
                    if list(outlines(original, PRESET_TEXT, weight)) != list(outlines(verified, PRESET_TEXT, weight)):
                        raise ValueError(f'Preset glyph outlines or advances changed at weight {weight}.')
            result.replace(output)
    print(f'{output.name}: {output.stat().st_size:,} bytes (source {source.stat().st_size:,})')
    print(f'{len(supported):,} source-supported site characters, {len(points - original_cmap):,} for system fallback')
    print('Verified the original weight axis and preset glyphs at 100, 400, 650, and 900.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Original Noto Sans SC variable WOFF2')
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    build(args.source, args.output)
