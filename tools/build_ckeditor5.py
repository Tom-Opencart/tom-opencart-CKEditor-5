import os
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = ROOT
TARGET = os.path.join('upload', 'admin', 'view', 'javascript', 'ckeditor5')
VERSION = '49.2.1'
MODULE_VERSION = '1.0.0'
ARCHIVE = os.path.join('release', 'ckeditor5_opencart3_events_' + MODULE_VERSION + '.ocmod.zip')


def run(cmd, cwd):
	r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, shell=(os.name == 'nt'))
	if r.returncode != 0:
		sys.exit(r.stderr or r.stdout)


def main():
	version = sys.argv[1] if len(sys.argv) > 1 else VERSION
	dist = os.path.join(BASE, 'dist')
	if os.path.isdir(dist):
		shutil.rmtree(dist)
	shutil.copytree(os.path.join(BASE, 'src', 'upload'), os.path.join(dist, 'upload'))

	work = tempfile.mkdtemp()
	try:
		run(['npm', 'pack', 'ckeditor5@' + version], work)
		tgz = [f for f in os.listdir(work) if f.endswith('.tgz')][0]
		run(['tar', 'xzf', tgz], work)
		pkg = os.path.join(work, 'package')
		target = os.path.join(dist, TARGET)
		browser = os.path.join(pkg, 'dist', 'browser')
		for f in ['ckeditor5.umd.js', 'ckeditor5.css']:
			shutil.copy(os.path.join(browser, f), os.path.join(target, f))
		os.makedirs(os.path.join(target, 'translations'))
		tr = os.path.join(pkg, 'dist', 'translations')
		for f in sorted(os.listdir(tr)):
			if f.endswith('.umd.js'):
				shutil.copy(os.path.join(tr, f), os.path.join(target, 'translations', f))
		for f in ['LICENSE.md', 'COPYING.GPL']:
			shutil.copy(os.path.join(pkg, f), os.path.join(target, f))
	finally:
		shutil.rmtree(work, ignore_errors=True)

	entries = []
	for dirpath, dirnames, filenames in os.walk(dist):
		for f in filenames:
			full = os.path.join(dirpath, f)
			entries.append((os.path.relpath(full, dist).replace(os.sep, '/'), full))
	entries.sort(key=lambda e: e[0])

	out = os.path.join(BASE, ARCHIVE)
	if os.path.exists(out):
		os.remove(out)
	with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
		for name, full in entries:
			info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
			info.compress_type = zipfile.ZIP_DEFLATED
			info.external_attr = 0o644 << 16
			with open(full, 'rb') as fh:
				z.writestr(info, fh.read())
	print('built', out, len(entries), 'files')


main()
