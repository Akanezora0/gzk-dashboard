"""Generate the policy review's display panels from existing chart assets."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)


def build(source, output):
    output.mkdir(parents=True, exist_ok=True)
    original = (source / 'twfe-event-study-themed.svg').read_bytes()
    root = ET.fromstring(original)
    bitmap = root.find(f'{{{NS}}}image')
    definitions = root.find(f'{{{NS}}}defs')
    receipt = {'source_sha256': hashlib.sha256(original).hexdigest(), 'outputs': {}}
    for name, title, height, crops in [
        ('twfe-baseline-a', '传统双向固定效应事件研究（a）', 673,
         [(0, 0, 545), (545, 1605, 128)]),
        ('twfe-intensity-bc', '政策强度事件研究（b）（c）', 1235,
         [(0, 548, 1235)]),
    ]:
        panel = ET.Element(f'{{{NS}}}svg', {
            'viewBox': f'0 0 2263 {height}', 'width': '2263', 'height': str(height),
            'role': 'img', 'aria-labelledby': 'figure-title',
        })
        ET.SubElement(panel, f'{{{NS}}}title', {'id': 'figure-title'}).text = title
        ET.SubElement(panel, f'{{{NS}}}metadata').text = json.dumps({
            'sourceSha256': receipt['source_sha256'],
            'sourceRasterBytesUnchanged': True, 'viewports': crops,
        })
        panel.append(copy.deepcopy(definitions))
        for y, source_y, crop_height in crops:
            viewport = ET.SubElement(panel, f'{{{NS}}}svg', {
                'x': '0', 'y': str(y), 'width': '2263', 'height': str(crop_height),
                'viewBox': f'0 {source_y} 2263 {crop_height}', 'overflow': 'hidden',
            })
            viewport.append(copy.deepcopy(bitmap))
        target = output / f'{name}.svg'
        ET.ElementTree(panel).write(target, encoding='utf-8', xml_declaration=True)
        receipt['outputs'][target.name] = hashlib.sha256(target.read_bytes()).hexdigest()
    trend = (source / 'chain-trends.svg').read_text()
    target = output / 'chain-trends.svg'
    target.write_text(trend.replace('关键词专利', '专利'))
    receipt['outputs'][target.name] = hashlib.sha256(target.read_bytes()).hexdigest()
    original = source / 'assets' / 'charts' / 'chain-effects.svg'
    if not original.exists():
        original = source / 'chain-effects.svg'
    if original.exists():
        root = ET.parse(original).getroot()
        root.set('width', '460')
        root.set('viewBox', '0 0 460 340')
        description = root.find(f'{{{NS}}}desc')
        if description is not None:
            description.text = '显示总体、上游、中游和下游政策估计值及 95% 置信区间。'
        for parent in root.iter():
            for child in list(parent):
                if child.tag == f'{{{NS}}}text' and float(child.get('x', '0')) >= 460:
                    parent.remove(child)
        target = output / 'chain-effects.svg'
        ET.ElementTree(root).write(target, encoding='utf-8', xml_declaration=True)
        receipt['outputs'][target.name] = hashlib.sha256(target.read_bytes()).hexdigest()
    return receipt


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(build(args.source, args.output), ensure_ascii=False, indent=2))
