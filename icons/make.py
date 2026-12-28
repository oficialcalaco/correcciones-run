from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def shot(n,out,z=1,bg='%23b23f2b'):
        os.makedirs(os.path.dirname(out),exist_ok=True);g=b.new_page(viewport=dict(width=n,height=n));g.goto(f'http://127.0.0.1:8124/correcciones-run/icons/icon.html?n={n}&z={z}&bg={bg}');g.screenshot(path=out,omit_background=bg=='none');g.close()
    shot(1024,'icons/icon-1024.png');shot(2732,'icons/splash-2732.png',.3)
    for d,n in dict(mdpi=48,hdpi=72,xhdpi=96,xxhdpi=144,xxxhdpi=192).items():shot(n,f'android/res/mipmap-{d}/ic_launcher.png')
    shot(432,'android/res/drawable-xxxhdpi/ic_fg.png',.62,'none')
