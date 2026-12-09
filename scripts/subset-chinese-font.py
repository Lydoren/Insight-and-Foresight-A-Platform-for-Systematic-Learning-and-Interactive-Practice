#!/usr/bin/env python3
"""Rebuild the common-character web font from Noto Sans SC variable WOFF2.

Install fonttools[woff] (FontTools and Brotli), then run
    python scripts/subset-chinese-font.py /path/to/NotoSansSC-original.woff2
"""

import argparse
from collections import Counter
from html import unescape
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT = ROOT / 'assets/fonts/NotoSansSC-Site.woff2'
COMMON_HAN_LIMIT = 420
SHELL_TEXT = ('index.html', 'src/components/site-navigation.js', 'src/core/brand.js',
              'src/pages/computer-home.js', 'src/pages/computer-visual.js')
UNICODE_ESCAPE = re.compile(r'\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))')
PRESET_TEXT = '拾迹计算实验室 学习图谱课外笔记 透视纹理与条件等待 按任务名筛选 UTF-8 λΣπ×÷±≥≤→∑'


def document_text(file):
    text = unescape(file.read_text(encoding='utf-8-sig'))
    return UNICODE_ESCAPE.sub(lambda match: chr(int(match[1] or match[2], 16))
                              if int(match[1] or match[2], 16) <= 0x10FFFF else '', text)


def is_han(char):
    return '\u3400' <= char <= '\u9fff'


def site_characters():
    points = set(range(0x20, 0x7F)) | {0xA0, 0x3000, 0xFFFD}
    points.update(map(ord, PRESET_TEXT))
    common_han = Counter()
    for file in sorted((ROOT / 'src').rglob('*')):
        if file.suffix in {'.js', '.css'} and file.is_file():
            text = document_text(file)
            common_han.update(char for char in text if is_han(char))
            points.update(ord(char) for char in text if char.isprintable() and not is_han(char))
    points.update(ord(char) for char, _ in common_han.most_common(COMMON_HAN_LIMIT))
    for file in SHELL_TEXT:
        points.update(ord(char) for char in document_text(ROOT / file) if char.isprintable())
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
    print(f'{len(supported):,} common interface and notation characters; the system font covers remaining text.')
    print('Verified the original weight axis and preset glyphs at 100, 400, 650, and 900.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Original Noto Sans SC variable WOFF2')
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    build(args.source, args.output)
