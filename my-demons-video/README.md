# فيديو «My Demons» — STARSET

فيديو موسيقي عمودي (1080×1920، ‏30 إطاراً في الثانية، ‏3:59) مبني من 11 صورة شخصية على أغنية
Starset – My Demons، باستخدام أداة [claude-code-video-toolkit](https://github.com/digitalsamba/claude-code-video-toolkit)
(محرّك Remotion وانتقالاتها: glitch وlight leak وzoom blur وRGB split والـ Vignette).

## أين استُخدم الذكاء الاصطناعي

| الخطوة | الأداة | النتيجة |
|---|---|---|
| الإيقاع | librosa (beat tracking) | ‏172 BPM، شبكة مازورات طول كل منها 2.78 ث، وكل القطعات على الإيقاع |
| بنية الأغنية | تشابه المازورات (Laplacian segmentation + chroma) | المقدمة، المقطعان، القرارات الأربعة، الجسر، الجزء الهادئ |
| بداية الغناء | طيف القناة الوسطى (mid/side + HPSS) | الغناء يبدأ عند 6.3 ث، فتظهر «MAYDAY» مع أول سطر |
| فصل الشخص عن الخلفية | MediaPipe selfie-multiclass | قصّ الشخص، وعمق ثلاثي الأبعاد (parallax)، وخلفية بديلة (فضاء/سماء) |
| الوجه والعينان | MediaPipe Face Landmarker | تأطير الكاميرا على الوجه، وعينا «الشيطان» الحمراوان |
| ملء الخلفية | OpenCV inpainting | خلفية بلا شخص تحت طبقة الـ parallax |

## خريطة المشاهد مع معنى الكلمات

| الوقت | الجزء | المعالجة البصرية |
|---|---|---|
| 0:00–0:31 | المقدمة والمقطع الأول: استغاثة، غرق، حصار، وألوان تضيع | ليل وبرودة، إشارة «MAYDAY» ونبض أحمر، رؤية مزدوجة، دوران، ثم يتحول اللون إلى رمادي |
| 0:31–0:59 | القرار الأول: طلب الخلاص والارتفاع نحو الضوء، والخوف من التحوّل إلى «شياطيني» | عودة اللون والضوء الذهبي، أشعة من الأعلى، شاشة مقسومة ليل/نهار، تعريض أبيض، ثم يرتفع ظلّك الأحمر |
| 1:01–1:24 | المقطع الثاني: شيء يسيطر عليه ويسحبه إلى العدم، ونداء للمساعدة | ظلام يزحف، الإطار ينكمش في الفراغ، لقطات قريبة للعينين |
| 1:24–1:49 | القرار الثاني | صعود نحو السماء، شاشة بثلاثة أعمدة، قطعات سريعة على الإيقاع، ثم الظل الشيطاني |
| 1:51–2:14 | الجسر: الهروب إلى الأعلى، البحث عن منقذ، ثم أن يصبح هو العدو | الكاميرا ترتفع على الجدران، طيران في السماء، يد ممدودة، ضوء من الأعلى، ثم الشيطان |
| 2:14–3:01 | الجزء الهادئ | تطفو في الفضاء (أسلوب Starset)، شمس دافئة، نسختان منك تلتقيان، ثم قفزة «hyperspace» |
| 3:01–3:53 | القراران الأخيران | أعلى طاقة: شبكة 4 صور، تعريض مزدوج، قطعات على كل نصف مازورة، وصدمة على الإيقاع |
| 3:53–3:59 | الخاتمة | الشياطين هُزمت: صورتك واقفاً بثقة، والعنوان |

كلمات الأغنية لا تُكتب على الشاشة (حقوقها محفوظة)؛ الصورة تتبع معناها مقطعاً بمقطع.

## إعادة التصدير

الأغنية والصور لا تُرفع إلى المستودع (الأغنية محمية بحقوق النشر والصور شخصية)، لذا ضعها محلياً أولاً:

```bash
# 1) Python 3.12 venv
uv venv --python 3.12 .venv && VIRTUAL_ENV=.venv uv pip install librosa soundfile mediapipe opencv-contrib-python-headless scikit-learn mutagen
# 2) models (storage.googleapis.com/mediapipe-models/...): selfie_multiclass_256x256.tflite, face_landmarker.task, yamnet.tflite -> work/models
# 3) analysis + photo prep (song at work/song.mp3, photos in <photos_dir>)
python scripts/python/analyze_audio.py work/song.mp3 work/analysis/audio.json
python scripts/python/prep_photos.py <photos_dir> work/models work/photos
python scripts/python/prep_assets.py work public && python scripts/python/make_shadows.py public
cp work/song.mp3 public/song.mp3 && cp work/analysis/beatmap.json src/data/ && cp public/photos/photos.json src/data/
# 4) fonts (Google Fonts, OFL) -> public/fonts: michroma.woff2, oxanium.woff2, reemkufi-ar.woff2
# 5) render
npm install
npm run render        # out/my-demons.mp4
```

- الكود الرئيسي: `src/timeline.ts` (قائمة اللقطات بالمازورة)، `src/components/Shots.tsx` (أنواع اللقطات والمؤثرات)، `src/components/Overlays.tsx` (العناوين والومضات والحبيبات).
- `src/toolkit/` منسوخة من claude-code-video-toolkit (رخصة MIT).
