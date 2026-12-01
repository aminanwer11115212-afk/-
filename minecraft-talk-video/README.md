# فيديو «Why I love Minecraft»: أنت تتحدث بالإنجليزية

فيديو عمودي (1080×1920، ‏30 إطاراً في الثانية، ‏0:59) تظهر فيه وأنت تتحدث بالإنجليزية عن ماين كرافت،
مبني بأداة [agent-video-toolkit](https://github.com/digitalsamba/agent-video-toolkit) (محرّك Remotion،
وأداة الوجه المتحدّث SadTalker نفسها التي تستخدمها الأداة).

## خطوات الإنتاج

| الخطوة | الأداة | ملاحظة |
|---|---|---|
| النص | `VOICEOVER-SCRIPT.md` | عشرة أسطر، وكل سطر له مشهد |
| الصوت الإنجليزي | Kokoro-82M (`am_michael`) على المعالج | أُضيف مخرج مدد الفونيمات إلى نموذج ONNX فصار لكل كلمة توقيت دقيق للترجمة |
| الوجه المتحدّث | SadTalker 256 (`--still --preprocess full`) على المعالج | الصوت مقسوم إلى نصفين عند فاصل بين سطرين، ويُعالَجان بالتوازي |
| حدّة الوجه | GFPGAN v1.4 بقوة 0.5 على قصاصة الوجه ثم لصقها بـ seamlessClone | يحافظ على الشبه ويزيل ضبابية التكبير |
| العالم المكعّب | SVG متساوي القياس مرسوم بالكود (`src/components/iso.tsx`) | رسوم أصلية، بلا أي ملفات أو شعارات من اللعبة |
| الموسيقى والمؤثرات | مُولَّدة بـ numpy (`scripts/python/make_sounds.py`) | لحن 8-bit أصلي، وفرقعة وانفجار وغيرها |
| التركيب | Remotion | ترجمة كاريوكي، ملصقات على الكلمات، شاشة مقسومة، شريط XP |

## خريطة المشاهد

| السطر | الصورة |
|---|---|
| 1. Hey guys… Minecraft | أنت بملء الشاشة، ملصق «MY FAVORITE GAME» ثم عنوان بحروف مكعّبة |
| 2. Just blocks, everywhere | شاشة مقسومة: العالم يرتفع مكعّباً مكعّباً |
| 3. Every single block is a choice | مكعّب عشب يسقط، ثم تنتشر حوله أنواع المكعبات |
| 4. Tiny wooden house… castle in the sky | بيت يُبنى قطعة قطعة، ثم قلعة على جزيرة طائرة |
| 5. Dig deep… diamonds… creeper | كهف بمشعل، جواهر تلمع، ثم اهتزاز وعلامة «!» حمراء |
| 6. When the sun goes down | الشمس تغيب، نجوم، وعيون حمراء في الظلام |
| 7. No rules… your world… imagination | ملء الشاشة مع ملصقات NO RULES وYOUR WORLD وIMAGINATION = ∞ |
| 8. Playing with friends… blew up the house | ثلاثة أصدقاء يبنون، ثم ينفجر البيت |
| 9. Tell me in the comments | صندوق تعليق يكتب السؤال |
| 10. See you in the next one | ملصق «SEE YOU NEXT TIME!» وتلاشٍ |

## إعادة التصدير

الصورة والصوت والفيديو لا تُرفع إلى المستودع (شخصية)، لذا تُعاد محلياً:

```bash
# 1) الأوزان (كلها من GitHub Releases):
#    SadTalker v0.0.2-rc (mapping_00109/00229، ‏SadTalker_V0.0.2_256)، ‏BFM_Fitting.zip وhub.zip من v0.0.2،
#    GFPGANv1.4.pth، ‏facexlib (detection_Resnet50_Final، ‏parsing_parsenet، ‏alignment_WFLW_4HG)،
#    kokoro-onnx model-files-v1.0 (kokoro-v1.0.onnx، ‏voices-v1.0.bin)
# 2) بيئتان: Python 3.12 لـ kokoro-onnx soundfile onnx، وPython 3.10 لـ SadTalker
#    (torch 2.4.0، ‏numpy 1.26، ‏basicsr 1.4.2 مع --no-build-isolation، ‏facexlib، ‏gfpgan، ‏face_alignment، ‏librosa)
# 3) الصورة: قصّ 9:16 حول الوجه إلى work/photo/source_1080x1920.png
python scripts/python/tts.py <weights> work/audio am_michael 1.0
cp work/audio/voiceover.json src/data/ && cp work/audio/voiceover.wav public/
scripts/run_sadtalker.sh <SadTalker> <python3.10> work
python scripts/python/enhance_paste.py <GFPGANv1.4.pth> work/photo/source_1080x1920.png public/talking.mp4 \
  "work/st/part1/<run>/temp_source_1080x1920##part1.mp4" "work/st/part1/<run>/source_1080x1920##part1.crop.json" \
  "work/st/part2/<run>/temp_source_1080x1920##part2.mp4" "work/st/part2/<run>/source_1080x1920##part2.crop.json"
python scripts/python/make_sounds.py public 59.3
npm install
npm run render        # out/minecraft-talk.mp4
```

تعديلات SadTalker المطلوبة مع numpy الحديثة هي نفسها التي في `docker/modal-sadtalker/app.py` في الأداة،
ويُضاف إليها في `src/utils/paste_pic.py` حشوة حول الصورة قبل `seamlessClone` (لأن الوجه قريب من حافة الإطار)،
وحفظ مربع القصّ في ملف `.crop.json`.

مع وجود GPU وحساب Modal، تقوم الأداة بالشيء نفسه أسرع وبجودة أعلى:
`uv run tools/soulx.py --image photo.png --audio voiceover.wav --output talking.mp4`.
