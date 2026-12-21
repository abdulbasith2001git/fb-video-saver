# FB Video Saver (Netlify version)

A simple page plus one small Netlify function. Paste a public Facebook video link,
tap Download HD or SD.

## Put it online (about 5 minutes, no coding)

1. Create a free account at https://github.com, click **New repository**, name it `fb-video-saver`.
2. Unzip this folder. On the new repo page click **uploading an existing file**, drag in
   everything (keep the `netlify` folder), and click **Commit changes**.
3. Create a free account at https://netlify.com (sign in with GitHub).
4. Click **Add new site > Import an existing project > GitHub**, pick `fb-video-saver`.
5. Leave all settings as they are and click **Deploy**. In about a minute you get a link like
   `https://something.netlify.app`. Open it on your phone and add it to your home screen.

## Good to know

- Works only for PUBLIC videos.
- If the in-page download is blocked, the video opens in a new tab. Tap the three dots
  (or long-press the video) and choose Download.
- Facebook changes its pages often and sometimes blocks cloud servers like Netlify's. If you
  get "No downloadable video found" on a video you know is public, that is the cause. The
  Python version (fb-video-saver.zip from earlier) is more reliable in that case.
- Netlify's free plan has generous limits for personal use. The function only reads the page,
  it never downloads the video itself, so usage stays tiny.
- Only download videos you own or have permission to save.
