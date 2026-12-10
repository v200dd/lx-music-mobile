"""Verify the car APK and confirm the mobile manifest keeps its identity."""

import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[2]
ANDROID = '{http://schemas.android.com/apk/res/android}'
MAIN_ACTIVITY = 'cn.toside.music.mobile.MainActivity'
ABIS = {'arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'}


def verify_manifest(path, *, car):
    manifest = ET.parse(path).getroot()
    app_id = 'cn.toside.music.mobile.car' if car else 'cn.toside.music.mobile'
    assert manifest.get('package') == app_id, f'Wrong application ID: {path}'
    activity = next(
        element for element in manifest.findall('./application/activity')
        if element.get(ANDROID + 'name') == MAIN_ACTIVITY
    )
    orientation = activity.get(ANDROID + 'screenOrientation')
    # The decoded binary manifest can print the enum name or its numeric value.
    assert orientation in ({'landscape', '0', '0x0'} if car else {None})
    assert any(
        category.get(ANDROID + 'name') == 'android.intent.category.LAUNCHER'
        for category in activity.findall('./intent-filter/category')
    ), 'Missing Android launcher entry'
    schemes = {item.get(ANDROID + 'scheme') for item in activity.findall('./intent-filter/data')}
    assert ('lxmusic-car' if car else 'lxmusic') in schemes
    assert ('lxmusic' if car else 'lxmusic-car') not in schemes
    assert any(
        item.get(ANDROID + 'authorities') == f'{app_id}.provider'
        for item in manifest.findall('./application/provider')
    ), 'Missing edition-specific file provider'
    assert all(
        item.get(ANDROID + 'name') != 'android.permission.REQUEST_INSTALL_PACKAGES'
        for item in manifest.findall('uses-permission')
    ), 'Unexpected APK installation permission'


def verify_assets(path):
    lock = json.loads((ROOT / 'src/config/bundledSourceLock.json').read_text())
    sources = {f"assets/bundled-sources/{item['slug']}.js": item['assetSha256'] for item in lock['sources']}
    with ZipFile(path) as apk:
        names = set(apk.namelist())
        packaged = {name for name in names if name.startswith('assets/bundled-sources/') and name.endswith('.js')}
        assert packaged == set(sources), 'Bundled music sources differ from the lock file'
        for name, sha in sources.items():
            assert hashlib.sha256(apk.read(name)).hexdigest() == sha, f'Source digest mismatch: {name}'
        original = ROOT / 'android/app/src/main/assets/script/user-api-preload.js'
        assert apk.read('assets/script/user-api-preload.js') == original.read_bytes()
        assert apk.getinfo('assets/index.android.bundle').file_size > 0, 'Missing React Native bundle'
        assert {name.split('/')[1] for name in names if name.startswith('lib/') and name.endswith('.so')} == ABIS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('car_manifest', type=Path)
    parser.add_argument('mobile_manifest', type=Path, nargs='?')
    args = parser.parse_args()
    verify_manifest(args.car_manifest, car=True)
    if args.mobile_manifest is not None:
        verify_manifest(args.mobile_manifest, car=False)
    verify_assets(args.apk)
    print('Verified car APK manifest and assets; all four Android ABIs are present.')


if __name__ == '__main__':
    main()
