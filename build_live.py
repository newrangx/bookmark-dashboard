import json, datetime, re

# ---- Threads (16) : 수집 원본 ----
raw = json.load(open('data/threads-saved-2026-12-11.json', encoding='utf-8'))

TH_TAGS = {
 'DgxImgTkkrm': ['AI·테크·앱', '툴 튜토리얼'],
 'DgxYI1CET-Q': ['AI·테크·앱'],
 'Dgw6wEQGJ-l': ['AI·테크·앱'],
 'Dgxi-jJEa4j': ['AI·테크·앱', '디자인 레퍼런스'],
 'DgwrqDlH0B-': ['커리어·구직', '글귀·마인드셋'],
 'Dgwe00Lk00r': ['AI·테크·앱', '마케팅·비즈니스'],
 'DgvzIM1E4CG': ['AI·테크·앱', '툴 튜토리얼'],
 'DgxAJvfGEB3': ['AI·테크·앱'],
 'DgvoWKAE6L2': ['AI·테크·앱'],
 'Dgtc6niqz3_': ['AI·테크·앱'],
 'DghGKCNGjKd': ['AI·테크·앱', '마케팅·비즈니스'],
 'Dgh8AbmE4W6': ['툴 튜토리얼', '인쇄·제작 실무'],
 'DggY8pAH5Jd': ['AI·테크·앱'],
 'Df9UmrDoPBF': ['인쇄·제작 실무'],
 'Db4MWKKkqWW': ['AI·테크·앱', '디자인 레퍼런스'],
 'DZkUOFeiA8V': ['마케팅·비즈니스', '툴 튜토리얼'],
}

import os, datetime
AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
def derive_date(code):
    n = 0
    for ch in code:
        n = n * 64 + AB.index(ch)
    ts = (n >> 23) + 1314220021721
    return datetime.datetime.fromtimestamp(ts / 1000, datetime.UTC).strftime('%Y-%m-%d')

CUTOFF = '2025-12-11'  # 최근 1년 이내 글만

def thumb(pid):
    p = 'thumbs/%s.jpg' % pid
    return p if os.path.exists(p) else ''

def first_line(b, n=90):
    s = (b or '').strip().split('\n')[0]
    s = re.sub(r'\s+', ' ', s).strip()
    return s if len(s) <= n else s[:n-1].rstrip() + '…'

threads = []
for r in raw:
    pid = r['u'].rsplit('/post/', 1)[1]
    body = re.sub(r'\s*\d+/\d+\s*$', '', r['b']).strip()
    threads.append({
        'source': 'live-sync-2026-12-11',
        'platform': 'threads',
        'url': r['u'],
        'author': '@' + r['h'],
        'title': first_line(body),
        'body': body,
        'savedAt': r['r'],
        'createdAt': r['d'],
        'image': thumb(pid),
        'tags': TH_TAGS.get(pid, ['AI·테크·앱']),
    })

# ---- Instagram (50) : 저장됨 그리드 상단부터 최신 50건 ----
IG = [
 (1,'DgwP-WBhkEu','','','','송년회·모임 분위기, 이거 하나로 종결입니다🔥 아직도 몸으로 뛰는 게임만 준비하시나요? 실제 행사장에서 테스트해 보니 남녀노소 난리가 났습니다🤣 ✅ 앱 설치 X, 회원가입 X ✅ 화면 QR코드만 찍으면 1초 만에 입장! ✅ 줄다리기, 박터뜨리기, 달리기, 허들, 수영, 두더지 잡기, 10m 권총사격, 10초 맞추기, 행운권 추첨까지 총 9종 수록! 연말 송년회 준비하는 총무님, 현장 텐션 확 올리고 싶은 동료 MC· 강사님들! 6명 이하로는 무제한 무료 테스트 가능하니 일단 직접 돌려보세요🙌 👇 지금 바로 댓글에 [ 야무진 ] 남겨주시면 무료 체험 링크 DM으로 바로 보내드립니다! 💌 #야무진모두의AI게임 #송년회게임 #연말모임게임 #레크리에이션 #행사MC #전문MC #워크숍게임 #동호회모임 #단체게임 #송년회준비 #AI게임 #야무진MC', ['AI·테크·앱','마케팅·비즈니스']),
 (2,'DgtWUj5BslR','','','',"Your old Android phone can become a live panel for your computer. It is a free tool called PhoneBox. Plug the phone in, or pair it over Wi-Fi, and it sits next to your keyboard showing live charts of your processor, memory and network, your Claude Code and Codex sessions with the model, timing and usage limits, and big touch buttons for your apps, music and shortcuts. Opt in, and Claude Code's permission questions show up on the phone with Allow and Deny buttons. It runs on Windows, Mac and Linux. No root, no account, any Android 5 or newer. The Windows agent is unsigned, so read the setup script before you run it. Send this to someone with a phone in a drawer. Comment PANEL and I'll send you the free repo and the full setup guide. Follow for tomorrow's cheat code. #ai #claude #android #opensource #tech", ['AI·테크·앱']),
 (3,'Dgh8W_5TtDa','','','','AI 릴스 만드는 친구 있으면, 이거 보내 주세요 📨 릴스 내레이션, 아직 돈 내고 만들고 있다면? 한 개발자가 일레븐랩스 같은 목소리 AI를 오픈소스로 풀었어요. 이름은 VoiceStudio. 깃허브 별이 벌써 12만 개가 넘었고, 맥·윈도우·리눅스에서 내 컴퓨터로 돌아가서 계정도, 구독료도 필요 없어요. ① 목소리 복제 → 깨끗한 녹음 하나를 넣으면 그 목소리로 새 문장을 읽어 줘요 ② 영상 더빙 → 영상을 넣으면 번역해서 원래 타이밍에 맞춰 더빙해 줘요 (646개 언어 지원) ③ 목소리 설계 → „차분하고 낮은 톤“처럼 글로 설명하면 새 목소리를 만들어 줘요 댓글에 ‚성우‘ 남기면 설치 방법이랑 따라 하는 순서까지 DM으로 보내 드릴게요. AI 릴스 꿀팁은 팔로우하고 먼저 받아 보세요 🙌 #AI릴스 #AI성우 #AI목소리 #오픈소스', ['AI·테크·앱','툴 튜토리얼']),
 (4,'DguoosVkn1v','LooK iNSIDE','2026-12-08','','', ['디자인 레퍼런스']),
 (5,'DguX7CmEmKj','PEAKON 피콘','2026-12-08','','', ['디자인 레퍼런스']),
 (6,'DgNUsVrkgKB','무기제작소ㅣ브랜드컨셉 기획 • 마케팅','2026-11-25','','', ['로고·브랜딩']),
 (7,'DgUfpApoybu','프롬왓 | AI 크리에이터','2026-11-28','','', ['AI·테크·앱','디자인 레퍼런스']),
 (8,'DgjoHjWoxJc','날아람 | N잡러 마케터','2026-12-03','','', ['마케팅·비즈니스']),
 (9,'Dgg-5a1y-uw','','','','이번 워크숍에서 새로 개발한 프로그램을 처음 해봤어요 🏇 이름은 \'모두의 경마\'. 폰에 대고 소리를 지르면 그 목소리만큼 우리 팀 말이 달려요. 처음엔 다들 쭈뼛쭈뼛하더니 출발하자마자 일어나서 소리 지르고 난리도 아니었어요 😂 체면이고 뭐고 다 내려놓게 되는 게임이에요. 국내최초로 만들었습니다 ^^', ['마케팅·비즈니스']),
 (10,'DgV_OK_y_-1','','','','집에 비행기 감성을 들여봤어요 ✈️ 📌댓글에 \'나도\' 남겨주세요. DM 보내드릴게요! ⚠️팔로우 후 댓글 남겨주셔야 오류 없이 발송돼요 📌또는 프로필링크 No. 373에서 확인하실 수 있어요 🏠바로가기 : @lallina.home 비행기에서 승무원들이 끌고 다니던 트롤리, 이걸 집에서 수납장으로 쓰니까 세상 힙한 인테리어가 되더라구요! 🩶 철컥하고 열리는 잠금장치부터 서랍을 하나씩 꺼내는 감각까지, 특유의 쇠맛 감성이 너무 매력적이에요. 좁은 기내 공간에 맞춰 설계된 만큼 크기 대비 수납력도 정말 좋은데요. ✔️ 여러 칸으로 나뉘어 깔끔한 물건 정리 ✔️ 책이나 가방을 넣으면 감각적인 수납장 ✔️ 커피용품을 올려두면 나만의 홈카페 ✔️ 와인과 위스키를 채우면 근사한 미니바 평범한 수납장 하나 바꿨을 뿐인데 공간 전체의 분위기가 달라지는 느낌! 🥂 실용적인데 흔하지 않고, 무심하게 놓아두기만 해도 멋스러워서 쇠테리어 좋아하시는 분들은 취향 저격일 거예요. #항공기트롤리 #감성인테리어 #수납장 #살림꿀템 #집꾸미기', ['여행·공간·전시','생활·DIY·문구']),
 (11,'DgMuQTPR5Il','morrre.dsgn','2026-11-25','','', ['디자인 레퍼런스']),
 (12,'DeUDjhTgY3Q','','','','A Colourful Escape • The underlying video was generated through AI (I mean the real video clip not the art) #artist #art #animation #illustration #reels', ['디자인 레퍼런스','AI·테크·앱']),
 (13,'DeLxIZjtayc','','','','Here’s the full tutorial on the double case you guys loved! And yes, now I know there’s a demand for other sizes, I’ll make those too! Stay tuned! #craft #slowliving #keepsake #analog #instax', ['생활·DIY·문구','인쇄·제작 실무']),
 (14,'Dfo20lZxiIA','','','','Die süßeste kleine Überraschung für deinen Lieblingsmenschen 🎄🙂‍↕️ Besuche uns jetzt auf Etsy und überrasche deinen Partner ❤️', ['생활·DIY·문구']),
 (15,'DeSsR0WImCd','','','','I just dropped some materials kits for the accordion hinge book. Comment KIT if you’d like one. I’ve been told the this method is called the reverse Australian Piano Hinge binding for reasons I have absolutely no clue about. If you know the origin story I would love to hear it so I can share this correctly. I made another book which is called a piano hinge which uses bamboo to slot paper together. Let me know if you want to see the difference - because surely there must be a connection somewhere. Ah bookbinding - always keeping me on my toes! Also when I was learning bookbinding and also when I teach it, some folk just hate the sewing, some folk love it. Which camp are you in? I’m a stitch lover btw!', ['인쇄·제작 실무','생활·DIY·문구']),
 (16,'DfhWs7ZR0d6','','','','Como tudo acontece por aqui 🤸‍♀️🪄🛠✨', ['인쇄·제작 실무']),
 (17,'DeA_cx1sYC1','시선소핫','2026-10-01','','', ['디자인 레퍼런스']),
 (18,'DdacNvohNRT','','','','🎉 “다온재 10주년, 친구 추천 이벤트! 🎉 11번째 진짜 겨울화보를 제공하는 가장 검증된 스튜디오. ☃️ 마감되기 전에 주변 친구들에게 알려주세요! 💕@소환하여 알려주신 분께 푸짐한 선물 드려요! 🎁 까꿍이상 3명 : 진짜 까꿍컷이 포함된 독사진 상품 제공 (60~70만원 상당) 🎁 프렌즈상 1명 : 다온재 시그니처 상품 제공 (150~165만원 상당) ✍️ 참여 방법 STEP 0. @daonjae ‘팔로우’ 꾹! STEP 1. 이 릴스를 ‘스토리’에 공유 STEP 2. 댓글에 친구 3명을 ‘@소환’. 참여 끝! + ADVANTAGE : 블로그 또는 카페에 포스팅하신다면 당첨 확률 UP! (작성 후 DM 또는 댓글 남겨주세요!) 💬 댓글 예시 (스토리 공유 완료 + 현재 개월 수 입력 + 친구 3명 소환) “스공완, 10개월 아기가 친구 추천해요! 얘들아 여기 좀 봐봐!💕 @친구1 @친구2 @친구3” “스공완, 15개월 아기가 친구 추천해요! 얘들아 겨울화보 어때?!💕 @친구1 @친구2 @친구3” 📌돌이 지난 아기도 선정 대상에 포함됩니다. 아이가 커가는 모습을 기록해주세요 :) 📌 댓글 남겨주시면 겨울 화보 안내링크 DM 발송됩니다. 📌 이벤트는 11월 말까지 진행되며, 선정되신 분은 개별 DM 드립니다. ━━━━━━━━━━━━ ☃️ 다온재 겨울 화보가 특별한 이유 0️⃣ 다온재 10년. 이제는 다 아시죠? 오직, 다온재만이 국내 유일 프리미엄 스튜디오라는 것을요! 한복+한옥+주변경관+작가그룹 모두가 비.교.불.가. 입니다🫡😆 다온재를 카피하는 스튜디오는 겉모습 흉내도 어렵습니다. 1️⃣ 한복 디자이너의 최고급 겨울 한복 추가 제공 👍🏻 타스튜디오에서 소품 취급받는 한복과는 비교를 불허하는 최상급, 최고급 한복이 준비되어 있습니다. [12월 · 1월 촬영] 가족 3벌 1회 한복 대여 비용 300만원 이상에 해당하는 세 가족 겨울 두루마기 추가 착장을 무상 제공합니다. → 한 번의 촬영으로 두 가지 겨울 한복 스타일 연출 가능 ✨ [11월 · 2월 촬영] 아기 겨울 두루마기 추가 제공 (아기만) → 아기 한복도 두 가지 느낌으로 더 풍성한 겨울 화보 연출 2️⃣ 10년의 시간, 그리고 11번째 겨울 2016년부터 쌓아온 10년의 노하우. 국내 가장 깊이 있는 노하우 보유 3️⃣ 진짜 북촌 한옥에서 만나는 겨울 빌라촌 한옥 ❌ 국내 유일, 실제 북촌 한옥 ✔️ 130평 대형 한옥 북촌집 50평 중형 한옥 삼청동집 진짜 한옥에서 완성되는 겨울 한복 화보를 경험하세요. ━━━━━━━━━━━━ ✔ Since 2016. 국내 유일! 프리미엄 한옥스튜디오 ✔ 23년 사진 경력 대표 + 14년 경력 한복 디자이너가 이끄는 전문 작가 그룹 ✔ 오뜨꾸뛰르 감성의 실크 한복과 진짜 한옥 공간의 조화 ✔ 까꿍 컨셉 원조 스튜디오 ✔ 다온재, 소문이 사실이 되는 경험. 비교불가, 가장 많은 후기와 선택으로 증명된 스튜디오 ☃️다온재가 준비한 11번째 겨울을 함께해요. 📞 상담문의 010-3786-5942 카카오채널 ‘다온재’ www.daonjae.com/winter #다온재 10주년 #한옥스튜디오 #돌스냅 한복스냅 #돌사진 #한옥돌잔치', ['마케팅·비즈니스','디자인 레퍼런스']),
 (19,'DfY8vTnkTgx','Ryo Takemasa','2026-11-04','','', ['디자인 레퍼런스']),
 (20,'DfhKMBlk8Yj','Knewnew 뉴뉴매거진','2026-11-08','','', ['디자인 레퍼런스']),
 (21,'DfUMLw8Gjyc','Baehaus','2026-11-03','','', ['디자인 레퍼런스']),
 (22,'DfYKZ61xbxJ','','','','Comment ”LINK“, 3 Cable Management 3D Print Ideas 📌 All model info in bio My desk had cables everywhere, so I made these 3. Grommet cable box, keyboard cable coil & cable clips. #3dprintideas #3dprinting #gadgets #tools #ideas', ['생활·DIY·문구','인쇄·제작 실무']),
 (23,'Dfa734JARF5','','','','', ['디자인 레퍼런스']),
 (24,'DesJ3KaSKTA','','','','Stop ruining your paper stacks with uneven cuts. This 3D template hack makes sizing your paper for journals, notepads, cards and more, perfectly straight every time. #papercrafts #craftinghacks #bookbinding #stationerymaking #diycrafts', ['인쇄·제작 실무','생활·DIY·문구']),
 (25,'DeIkPo_xR1B','','','','Me encanta crear marcas con personalidad propia, desarrollando un lenguaje visual que fluye de forma natural 🐾🐶✨️. Actualmente estoy reservando algunos espacios para diseño de marca. Si estás listo para dar vida a tu visión, envíame un mensaje directo 🩷🫶 #branding #petshop #diseñologo #brand #petlovers', ['로고·브랜딩']),
 (26,'DcQ5nLkId61','','','','It starts with a single clove. Then comes the soil, the harvest, the hands, the journey and finally, what reaches your kitchen. Garlic isn’t just an ingredient. It’s a story of where it comes from. This is Garlic World. 🧄 What’s the one dish you simply can’t imagine without garlic?', ['로고·브랜딩','마케팅·비즈니스']),
 (27,'DfAKEOktjp5','','','','And it’s pure distorted scanography, scanner art glitchy colourful chaos 🔸🟡🟦🔶 Hope these colours and textures don’t break ya screen!! A mixture of everything I’m making from textures, to collages to glitched faces 🌀 Wanna make something cool together? 📧 brontepalmer@me.com #scanography #scannerart #scanner #glitchart #distorted', ['디자인 레퍼런스']),
 (28,'DfXNwKKvJFe','','','','No AI. Just good ol fashioned handmade work 🤙📸 Every frame you see is a hand cut picture of me, photographed against any cool looking textures I could find: walls, signs, flowers, mosaic tiles, palm trees, beach sand, graffiti, etc I photographed the first third of the cutouts in NYC, the second third (bicycle scene) in Amsterdam, and the last third (beach scene) in Barcelona. A real international stop motion adventure! ✈️🌎 For all the cutouts I first filmed myself acting out all the motions, then removed the background every frame, printed them out, then cut them out by hand Yay for hand made work! The proccess IS the point! #stopmotionanimation #creative #artist #nycartist #handmade', ['디자인 레퍼런스']),
 (29,'DfVqIG9I1gm','','','','Módulos @vansecuador 💥', ['디자인 레퍼런스']),
 (30,'DfSsK-Pla35','','','','ChattySnaps buttons are gaining popularity, and it’s clear why. Create custom designs and style them your way: on clothes, on accessories, on keys. Made with MPRO 1.25" Manual Press', ['인쇄·제작 실무','로고·브랜딩']),
 (31,'DdtBaIMui2h','','','','if you watched this all the way through, thank you so much 😭💙 i work very hard at my craft and am working on a gigantic project to bring long time ideas all together, so i really appreciate anyone that supports my illustrations in the meantime 😭💙', ['디자인 레퍼런스']),
 (32,'DezuLbyyY5r','','','','Vem ver como a gente produz nossas blind bags “gatos_meme”! 🐈‍⬛ 📦 #blindbag #gato #art #noai', ['인쇄·제작 실무','생활·DIY·문구']),
 (33,'Del-IGkk7sw','트립고잉 tripgoing','2026-10-17','','', ['여행·공간·전시']),
 (34,'Dc5LK82saLG','','','','timeline v. i edited this collage effect in DAVINCI RESOLVE in under 10MIN if you want to learn how to edit it step by step, follow me and comment COLLAGE for the tutorial!! DONT WANT TO WASTE TIME EDITING? comment TEMPLATE for the exact timeline, pre-built & ready to drop your own clips in. NO REBUILDING FROM SCRATCH! ib: @isovlogs_ #videoediting #videography #davinciresolve #switzerland #travel', ['툴 튜토리얼','디자인 레퍼런스']),
 (35,'DbdJlvvIH1f','','','',"made and ripped open a pack of my alien sticker flakes just for you! ✨ sitting next to the machine while it's cutting these packs is NOT great, but it does give a satisfying AF rip 😌 #stickerflakes #handmade #kawaiiart #aftonsparv #stickershop", ['인쇄·제작 실무','생활·DIY·문구']),
 (36,'Dbdxa0aTZkv','','','','👩🏻‍💻편집 퀄리티 올리는 법👇 오디오 박자에 맞춰 컷을 나누면 영상이 훨씬 자연스럽고 몰입감 있어집니다. 대부분은 감으로 편집하지만, 비트에 정확히 맞추는 것만으로도 완성도가 확실히 달라집니다! 📌 저장해두고 다음 영상 편집할 때 바로 활용해 보세요! 팔로우하시고 더 많은 릴스 편집 꿀팁 받아가세요. #릴스편집 #영상편집 #숏폼제작 #릴스꿀팁 #인스타릴스', ['툴 튜토리얼','마케팅·비즈니스']),
 (37,'Dee2-WMiELL','','','','Order in DM @effortory.studio', ['보관(광고·유머)']),
 (38,'DdOkNdGpkq5','','','','올 겨울 훗카이도를 함께 걸을 사람에게 보내주세요 ☃️ ⠀ 📍비에이, 일본 ⠀ #여행릴스 #훗카이도여행 #비에이투어 #hokkaidotrip #travelreels', ['여행·공간·전시']),
 (39,'Dee6geqOf0e','','','','Design graduates starting a business. Marketing strategy? Stickers everywhere. #founderstory #branddesign #marketingcampaign #newproduct #newlogo', ['마케팅·비즈니스','로고·브랜딩']),
 (40,'DcWTuPdqzzS','','','','Lost in the magic of Tokyo 🗼', ['여행·공간·전시']),
 (41,'DeeOUoRh7N4','','','',"My tap keeps reminding me of Tokyo and it won't stop... 💧 When was the last time you went to Japan? 🇯🇵 I need to go back soon! 😀 Prints available 🖼 Check out the link in my bio 👆🏻 #tokyo #tokyodrift #photography #travel #japan", ['여행·공간·전시','디자인 레퍼런스']),
 (42,'DeOkD3rBHrx','','','','피치바이피치가 만든 무주 아날로그 사진 여행 키트👉👈,, 전북 무주는 자연으로 시작해 자연으로 끝나는 곳이에요. 처음엔 딱히 할 게 없어 보여도 품 넓은 산, 계곡, 소박한 마을 풍경이 머무는 내내 마음을 포근하게 감싸준답니다. 이런 무주엔 필름 카메라가 참 잘 어울려서 [무주 아날로그 사진 여행 키트]를 만들었어요. 📷🎞️ 어떤 장면에도 빈티지한 분위기를 덧입혀주는 후지 퀵스냅 400 일회용 카메라와 촬영 스폿 11곳이 담긴 일러스트 지도까지! 덕유산 향적봉부터 반딧불이를 만나는 내도리강변까지 가이드 역할을 하는 포트 스폿 지도를 따라 나만의 무주를 남겨보세요 🌿 📦 키트 구성 무주 풍경 일러스트 후지 퀵스냅 400 일회용 카메라 (27장) 무주 사진 촬영 스폿 11곳 사진 여행 지도 + 추가 옵션: <피치 바이 매거진> 무주 특별호 이런 분에게 적극 추천해요🫶 🐿️아날로그 감성을 사랑하는 분 🐿️자연 속에서 힐링하며 풍경을 기록하는 걸 좋아하는 분 🐿️소중한 사람에게 특별한 여행을 선물하고 싶은 분 무주를 더 깊이 알고 싶다면 <피치 바이 매거진> 무주 특별호와 함께 해보세요. 무주의 자연, 사람들, 정기용 건축가의 공공 건축물, 맛집과 명소까지 담았어요.📖🍽️🌳 👉 구매 링크는 프로필 링크에서 확인하세요! 디자인 : 피칸트', ['여행·공간·전시','인쇄·제작 실무']),
 (43,'DduO8pLOBc0','','','','Fazendo cada embalagem com muito carinho ❤️ Faça sua encomenda através do Whats link na Bio.', ['인쇄·제작 실무']),
 (44,'DebWqczktUS','체다 | 경제•비즈니스•돈 이야기','2026-10-13','','', ['마케팅·비즈니스']),
 (45,'DedsW8EjU2g','닷무브 | dot move','2026-10-13','','', ['디자인 레퍼런스']),
 (46,'DeEd44zy6iL','','','','클로드에 PDF, 그대로 올리고 계신가요? 올리기 전에 글만 뽑으면 토큰이 훨씬 덜 듭니다 📄➡️📝 📌 MarkItDown — 마이크로소프트가 만든 무료 오픈소스 📌 PDF·워드·엑셀·피피티 → 마크다운(글자만 남긴 파일) 📌 클로드 데스크톱에 연결하면 대화창에서 바로 변환 ※ 그림·차트가 중요한 문서는 PDF 그대로 올리세요. 변환하면 글만 남습니다. ※ 줄어드는 양은 문서마다 달라요. 💬 설치·연결 방법은 댓글에 ’마크다운‘ 👉 DM으로 보내드립니다 📩', ['AI·테크·앱','툴 튜토리얼']),
 (47,'DdY5ax2KiA_','','','','. 이번엔 [ 졸업앨범 키링 ] 낋여왔어요. . . #nfc키링 #에듀테크 #강원특별자치도교육청 #특수교육 #졸업앨범', ['인쇄·제작 실무','생활·DIY·문구']),
 (48,'DeCVxV-q6NQ','','','','#복권 . 연수 강사 갈 때마다 만들어서 선물하던 복권. . 만드는 법 공유해요. . 행사나 모임에서 하기 좋고 . 지인들 선물하기 좋고 . 수업시간에 활용하기 좋은 것 같아서..10년 전부터 쓰던 잔기술(?) 공유합니다. #특수교육 #강원특별자치도교육청 #특수교사 #오늘뭐하지', ['생활·DIY·문구','인쇄·제작 실무']),
 (49,'DdyBDDqgiWZ','','','','지난 여름, SUMMER ARCHIVE 2026을 마치고 오래 기억할 수 있도록 작은 책으로 만드는 작업을 했습니다. 한 계절에 대한 사진과 글을 직접 펼쳐볼 수 있는 형태로 만들어보니, 디지털로 기록할 때와는 또 다른 매력을 느낄 수 있었습니다. 앞으로 조금씩 이런 작업을 계속 이어가려고 합니다. - 나중에는 누구나 자신의 이야기를 다양한 형태로 남겨볼 수 있도록 준비해보려고 합니다 :)', ['인쇄·제작 실무']),
 (50,'DdSsZ2ZphKN','','','','Comment “ Link ” 🍫✨ Making Celebrations Sweeter, One Chocolate At A Time Customized Chocolates For Every Special Occasion 💝 📞 9526050188 📩 DM Or Call To Book Your Order #CustomizedChocolate #PersonalizedChocolate #ChocolateGift #ChocolateLover #CustomMade BirthdayChocolate WeddingChocolate EngagementChocolate ReturnGifts BulkOrders GiftIdeas KeralaBusiness SmallBusiness ChocolateArt HandmadeWithLove', ['마케팅·비즈니스']),
]

insta = []
for n, pid, author, date, kind, body, tags in IG:
    body = body.strip()
    title = first_line(body) if body else (author or 'Instagram 저장')
    if not body and author and date:
        title = author + ' · ' + date
    insta.append({
        'source': 'live-sync-2026-12-11',
        'platform': 'instagram',
        'url': 'https://www.instagram.com/p/%s/' % pid,
        'author': author,
        'title': title,
        'body': body,
        'savedAt': '',
        'createdAt': ((date or derive_date(pid)) + 'T00:00:00Z'),
        'image': thumb(pid),
        'tags': tags,
        'order': n,
    })

items = threads + insta
before = len(items)
items = [i for i in items if i.get('createdAt') and i['createdAt'][:10] >= CUTOFF]
dropped = before - len(items)
doc = {
    'version': 'live-sync-2026-12-11.3',
    'generatedAt': '2026-12-11T02:40:00+09:00',
    'source': 'threads.com/saved + instagram.com/newrangx/saved/all-posts (2026-12-11 02:10~02:35 KST)',
    'cutoff': CUTOFF,
    'counts': {'threads': sum(1 for i in items if i['platform']=='threads'),
               'instagram': sum(1 for i in items if i['platform']=='instagram'),
               'total': len(items)},
    'items': items,
}
for it in items:
    it.pop('order', None)

with open('data/latest-bookmarks.json', 'w', encoding='utf-8') as f:
    json.dump(doc, f, ensure_ascii=False, indent=1)

print('threads', len(threads), 'insta', len(insta), 'total', len(items), 'dropped(old/undated)', dropped)
urls = [i['url'] for i in items]
print('dup urls:', len(urls) - len(set(urls)))
print('no title:', sum(1 for i in items if not i['title']))
