"""Export policy chart data from the published series and regression table."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET


def build(source, output):
    charts, sources = {}, {}
    for name in ['policy-evolution', 'diffusion-patents', 'chain-trends']:
        path = source / 'assets/charts' / (name + '.svg')
        metadata = json.loads(ET.parse(path).find('{http://www.w3.org/2000/svg}metadata').text)
        charts[name] = {'years': metadata['years'], 'series': metadata['series']}
        sources[str(path.name)] = hashlib.sha256(path.read_bytes()).hexdigest()
    path = source / 'data/regression-results.csv'
    with path.open(encoding='utf-8-sig', newline='') as stream:
        rows = list(csv.DictReader(stream))
    def result(row, name):
        return {'name': name, 'value': float(row['系数']), 'lower': float(row['CI下限']),
                'upper': float(row['CI上限']), 'n': int(row['观测数'])}
    charts['baseline-robustness'] = [result(r, name) for r, name in zip(rows[:3], ['基准模型', '剔除直辖市', '剔除2025年'])]
    charts['chain-effects'] = [result(rows[0], '总体政策')] + [result(r, r['模型或政策']) for r in rows[3:6]]
    sources[path.name] = hashlib.sha256(path.read_bytes()).hexdigest()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({'charts': charts, 'sources': sources}, ensure_ascii=False, separators=(',', ':')))
    print(json.dumps({'charts': list(charts), 'output': str(output), 'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    build(args.source, args.output)
