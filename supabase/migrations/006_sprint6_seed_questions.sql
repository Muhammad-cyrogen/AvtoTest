-- SPRINT 6 — ishga-tushirish: dastlabki YHQ savollar bazasini kengaytirish (20 -> 60 savol)
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori
-- Barcha savollar O'zbekiston Respublikasi Yo'l harakati qoidalari (ochiq rasmiy qoidalar)
-- asosida o'zimiz tomonidan mualliflik-xolis tarzda tayyorlangan va idempotent.

-- ============================================================================
-- 1. YANGI ASOSIY MAVZULAR (jami 10 ta kategoriya: 7 mavzu + 3 yo'l belgilari toifasi)
-- ============================================================================

insert into public.categories (id, slug, kind, title, description, icon_key, order_index)
values
  (
    '22222222-2222-4222-8222-222222222209',
    'piyodalar-temiryol',
    'topic',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Piyodalar o''tish joylari, avtobus bekatlari, temir yo''l kesishmalari va maxsus transport ustuvorligi.',
    'footprints',
    9
  ),
  (
    '22222222-2222-4222-8222-222222222210',
    'xavfsizlik-chiroqlar',
    'topic',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Xavfsizlik kamari, telefon, tungi yoritish chiroqlari, avariya belgisi va texnik nosozliklar.',
    'shield-check',
    10
  )
on conflict (slug) do update set
  kind = excluded.kind,
  title = excluded.title,
  description = excluded.description,
  icon_key = excluded.icon_key,
  order_index = excluded.order_index;

-- ============================================================================
-- 2. QO'SHIMCHA 40 TA YHQ SAVOLI (order_index 21..60, jami 60 ta savol)
-- ============================================================================

insert into public.questions (
  id,
  order_index,
  category_id,
  topic_title,
  question_text,
  explanation_text,
  rule_reference,
  illustration_key,
  image_url,
  is_road_sign,
  difficulty
)
values
  -- Chorrahalardan o'tish qoidalari (21-24)
  (
    '11111111-1111-4111-8111-111111111121',
    21,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Tartibga solinmagan chorrahada asosiy yo''l o''z yo''nalishini o''zgartirsa, asosiy yo''lda kelayotgan ikki haydovchi o''zaro qaysi qoidaga amal qilishi kerak?',
    'Asosiy yo''l yo''nalishini o''zgartirgan chorrahada asosiy yo''lda harakatlanayotgan haydovchilar o''zaro teng ahamiyatli yo''llar qoidasiga — ya''ni o''ng tomondan yaqinlashayotgan transport vositasiga yo''l berish qoidasiga amal qiladilar.',
    'O''zbekiston YHQ, tartibga solinmagan chorrahalar bo''limi',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111122',
    22,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Teng ahamiyatli yo''llar kesishmasida (chorrahada) tramvay va yengil avtomobil bir vaqtda yaqinlashganda qaysi transport vositasi ustunlikka ega?',
    'Teng ahamiyatli chorrahalarda tramvay harakatlanish yo''nalishidan qat''i nazar relssiz transport vositalariga nisbatan ustunlikka ega. Shuning uchun yengil avtomobil haydovchisi tramvayga yo''l berishi shart.',
    'O''zbekiston YHQ, teng ahamiyatli chorrahalardan o''tish qoidasi',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111123',
    23,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Svetoforning yashil chirog''i yonib turgan bo''lsa-da, chorraha ortida tirbandlik yuzaga kelib, haydovchi chorraha ichida to''xtab qolishga majbur bo''lsa, chorrahaga kirish mumkinmi?',
    'Agar oldinda tirbandlik hosil bo''lib, haydovchi chorrahada to''xtab ko''ndalang yo''nalishdagi transport harakatiga to''siq yaratadigan bo''lsa, hatto yashil chiroq yonganda ham chorrahaga kirish taqiqlanadi.',
    'O''zbekiston YHQ, chorrahalardan o''tish umumiy qoidalari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111124',
    24,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Ikkinchi darajali yo''ldan asosiy yo''lga chiqib o''ngga burilayotgan haydovchi asosiy yo''lda harakatlanayotgan transport vositalariga yo''l berishi shartmi?',
    'Ha, ikkinchi darajali yo''ldan kelayotgan haydovchi o''zining keyingi harakat yo''nalishidan (o''ngga, chapga yoki to''g''riga) qat''i nazar, asosiy yo''lda kelayotgan barcha transport vositalariga yo''l berishi shart.',
    'O''zbekiston YHQ, teng bo''lmagan yo''llar kesishmasi',
    null,
    null,
    false,
    'easy'
  ),

  -- Tezlik cheklovlari (25-28)
  (
    '11111111-1111-4111-8111-111111111125',
    25,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'O''zbekistonda 5.1 «Avtomagistral» belgisi o''rnatilgan yo''llarda yengil avtomobillar uchun ruxsat etilgan eng yuqori tezlik qancha?',
    'O''zbekiston Yo''l harakati qoidalariga muvofiq, avtomagistrallarda yengil avtomobillarning eng yuqori harakatlanish tezligi soatiga 110 km dan oshmasligi kerak.',
    'O''zbekiston YHQ, harakatlanish tezligi (79-band)',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111126',
    26,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'Maktab va maktabgacha ta''lim muassasalari oldidagi yo''llarda (300 metrgacha bo''lgan masofada) ruxsat etilgan eng yuqori tezlik qancha?',
    'Bolalar xavfsizligini ta''minlash maqsadida O''zbekiston YHQda maktab va bog''chalar oldidagi yo''llarda (300 metrgacha masofada) tezlikni soatiga 30 km dan oshirmaslik belgilangan.',
    'O''zbekiston YHQ, harakatlanish tezligi (78-band)',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111127',
    27,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'Mexanik transport vositasini shatakka olib (buksirovka qilib) harakatlanayotganda ruxsat etilgan eng yuqori tezlik qancha?',
    'Shatakka olish paytida transport vositalarining boshqaruvchanligi va tormoz yo''li o''zgaradi. Shu sababli YHQga muvofiq shatakka olganda tezlik soatiga 50 km dan oshmasligi shart.',
    'O''zbekiston YHQ, harakatlanish tezligi (80-band)',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111128',
    28,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'Haydovchi harakatlanish tezligini tanlashda belgilangan cheklovdan tashqari nimalarni hisobga olishi shart?',
    'Haydovchi nafaqat ruxsat etilgan chegara ichida yurishi, balki harakat jadalligi, transport va yuk holati, yo''l hamda ob-havo sharoitini (yomg''ir, tuman, sirpanchiq) hisobga olib, xavf paydo bo''lganda to''xtashga ulguradigan tezlikni tanlashi shart.',
    'O''zbekiston YHQ, tezlik tanlash umumiy talablari',
    null,
    null,
    false,
    'easy'
  ),

  -- To'xtash va to'xtab turish (29-32)
  (
    '11111111-1111-4111-8111-111111111129',
    29,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'Yo''nalishli transport vositalari (avtobus) to''xtash bekatlaridan kamida necha metr masofada boshqa transport vositalarining to''xtashi taqiqlanadi (yo''lovchi chiqarish/tushirishga xalaqit bermaydigan hollar mustasno)?',
    'Bekat maydonchasidan 15 metrdan kam masofada to''xtash jamoat transportining bekatga yaqinlashishiga va jo''nab ketishiga xalaqit beradi, shu bois YHQ bilan taqiqlanadi.',
    'O''zbekiston YHQ, to''xtash va to''xtab turish qoidalari',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111130',
    30,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'To''xtab turgan avtomobil bilan sidirg''a yotiq chiziq (yoki qatnov qismining qarama-qarshi cheti) orasidagi masofa necha metrdan kam bo''lsa to''xtash taqiqlanadi?',
    'Boshqa avtomobillar sidirg''a chiziqni bosmasdan xavfsiz o''tib keta olishi uchun to''xtagan transport vositasi bilan sidirg''a chiziq (yoki ajratuvchi bo''lak) orasida kamida 3 metr masofa qolishi shart.',
    'O''zbekiston YHQ, to''xtash taqiqlangan joylar',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111131',
    31,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'Bir yo''nalishda uchdan kam harakatlanish bo''lagi bo''lgan ko''prik, estakada va yo''l o''tkazgichlarda hamda ularning ostida to''xtashga ruxsat beriladimi?',
    'Yo''q, bir yo''nalishda 3 tadan kam bo''lagi bo''lgan ko''priklar, estakadalar, yo''l o''tkazgichlar va ularning ostida to''xtash harakat xavfsizligiga jiddiy xavf soladi hamda qat''iyan taqiqlanadi.',
    'O''zbekiston YHQ, to''xtash va to''xtab turish qoidalari',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111132',
    32,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'Yo''lovchi tushirish yoki yuk ortish bilan bog''liq bo''lmagan holda transport vositasining harakatini qancha vaqtgacha to''xtatib turish «to''xtash» hisoblanadi?',
    'YHQ ta''rifiga ko''ra, transport vositasining 5 daqiqagacha muddatga harakatsiz holatga keltirilishi (shuningdek yo''lovchilarni chiqarish/tushirish yoki yuk ortish/tushirish uchun zarur vaqt) «to''xtash», undan ortiq muddat esa «to''xtab turish» hisoblanadi.',
    'O''zbekiston YHQ, asosiy tushunchalar va atamalar',
    null,
    null,
    false,
    'easy'
  ),

  -- Svetofor va tartibga soluvchi (33-36)
  (
    '11111111-1111-4111-8111-111111111133',
    33,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Chorrahada svetofor ishlab turgan, shu bilan birga tartibga soluvchi (YPX xodimi) ham ishora berayotgan bo''lsa, haydovchi qaysi ko''rsatmaga bo''ysunishi shart?',
    'Yo''l harakati qatnashchilari tartibga soluvchining ishoralari svetofor chiroqlariga, yo''l belgilari va yo''l chiziqlariga zid bo''lsa ham, birinchi navbatda tartibga soluvchiga bo''ysunishlari shart.',
    'O''zbekiston YHQ, tartibga soluvchi ishoralari ustuvorligi',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111134',
    34,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Tartibga soluvchining qo''llari yon tomonga uzatilgan yoki pastga tushirilgan holatda uning ko''krak va orqa tomonidan kelayotgan transport vositalari qanday harakat qilishi kerak?',
    'Tartibga soluvchining ko''krak va orqa tomonidan barcha transport vositalari hamda piyodalar harakati taqiqlanadi (buni eslab qolish oson: «ko''krak va orqa — devor»). Faqat uning chap va o''ng yon tomonidan to''g''riga va o''ngga yurish mumkin.',
    'O''zbekiston YHQ, tartibga soluvchi ishoralari',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111135',
    35,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Tartibga soluvchining o''ng qo''li oldinga uzatilgan holatda uning chap yon tomonidan yaqinlashayotgan relssiz transport vositalari qaysi yo''nalishlarda yurishi mumkin?',
    'O''ng qo''l oldinga uzatilganda tartibga soluvchining chap yon tomonidan kelayotgan relssiz transport vositalariga barcha yo''nalishlarda (to''g''riga, o''ngga, chapga va qayrilib olishga) harakatlanishga ruxsat beriladi.',
    'O''zbekiston YHQ, tartibga soluvchi ishoralari',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111136',
    36,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Svetoforning qizil va sariq chiroqlari bir vaqtda yonganda haydovchiga harakatni boshlashga ruxsat beriladimi?',
    'Yo''q, qizil va sariq chiroqning birgalikda yonishi harakatlanishni taqiqlaydi va tez orada ruxsat beruvchi yashil chiroq yonishi haqida xabar beradi. Haydovchi faqat yashil chiroq yongandan keyin harakatni boshlashi kerak.',
    'O''zbekiston YHQ, svetofor ishoralari',
    null,
    null,
    false,
    'easy'
  ),

  -- Quvib o'tish va manyovrlar (37-40)
  (
    '11111111-1111-4111-8111-111111111137',
    37,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'Qarama-qarshi bo''lakka chiqib quvib o''tishni boshlashdan oldin haydovchi nimalarga ishonch hosil qilishi shart?',
    'Haydovchi quvib o''tish uchun qarama-qarshi bo''lak yetarli masofada bo''sh ekaniga, orqadan kelayotgan transport uni quvib o''tishni boshlamaganiga va manyovrdan so''ng o''z bo''lagiga xalaqit bermasdan qaytib kira olishiga ishonch hosil qilishi shart.',
    'O''zbekiston YHQ, quvib o''tish qoidalari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111138',
    38,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'Yo''lning ko''rinish masofasi hech bo''lmaganda bir yo''nalishda necha metrdan kam bo''lgan qismlarida qayrilib olish (razvorot) taqiqlanadi?',
    'YHQga ko''ra, yo''lning ko''rinish masofasi kamida bir yo''nalishda 100 metrdan kam bo''lgan joylarda, shuningdek piyodalar o''tish joylari, ko''priklar, tunnellarda va temir yo''l kesishmalarida qayrilib olish taqiqlanadi.',
    'O''zbekiston YHQ, qayrilib olish qoidalari',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111139',
    39,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'Chorrahada transport vositasini orqaga harakatlantirishga (zadniy xod) ruxsat beriladimi?',
    'Yo''q, chorrahalarda, piyodalar o''tish joylarida, bekatlarda, ko''priklarda va temir yo''l kesishmalarida orqaga harakatlanish qat''iyan taqiqlanadi. Ruxsat etilgan joylarda ham bu manyovr xavfsiz bo''lishi kerak.',
    'O''zbekiston YHQ, orqaga harakatlanish qoidalari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111140',
    40,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'O''ngga, chapga burilish yoki qayrilib olishdan oldin haydovchi (agar yo''l belgilari boshqacha ko''rsatmagan bo''lsa) qatnov qismida qanday holatni egallashi shart?',
    'Haydovchi manyovrdan oldin harakat yo''nalishiga mos chetki holatni — o''ngga burilishda o''ng chetki bo''lakni, chapga burilish yoki qayrilib olishda esa chap chetki bo''lakni oldindan egallashi shart.',
    'O''zbekiston YHQ, manyovr qilish qoidalari',
    null,
    null,
    false,
    'medium'
  ),

  -- Imtiyoz belgilari (41-42)
  (
    '11111111-1111-4111-8111-111111111141',
    41,
    '22222222-2222-4222-8222-222222222206',
    'Imtiyoz belgilari',
    'Rasmda ko''rsatilgan 2.1 «Asosiy yo''l» belgisi (sariq romb) haydovchiga qanday huquq beradi?',
    '2.1 «Asosiy yo''l» belgisi tartibga solinmagan chorrahalardan kesishayotgan ikkinchi darajali yo''ldagi transport vositalariga nisbatan birinchi bo''lib o''tish huquqini beradi.',
    'O''zbekiston YHQ, 2.1 imtiyoz belgisi',
    null,
    '/question-images/sign-main-road-2-1.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111142',
    42,
    '22222222-2222-4222-8222-222222222206',
    'Imtiyoz belgilari',
    'Yo''lning tor qismi oldida 2.6 «Qarama-qarshi harakatlanishning ustunligi» belgisi (qizil hoshiyali doirada qizil va qora strelka) o''rnatilgan bo''lsa, haydovchi nima qilishi shart?',
    '2.6 belgisi tor yo''l qismida qarama-qarshi kelayotgan transport vositasiga ustunlik berilganini bildiradi. Agar harakat qarama-qarshi transportga xalaqit bersa, haydovchi tor qismga kirmasdan yo''l berishi shart.',
    'O''zbekiston YHQ, 2.6 imtiyoz belgisi',
    null,
    null,
    true,
    'medium'
  ),

  -- Taqiqlovchi belgilar (43-45)
  (
    '11111111-1111-4111-8111-111111111143',
    43,
    '22222222-2222-4222-8222-222222222207',
    'Taqiqlovchi belgilar',
    'Rasmda ko''rsatilgan 3.1 «Kirish taqiqlangan» belgisi o''rnatilgan yo''l qismiga qaysi transport vositalarining kirishiga ruxsat beriladi?',
    '3.1 belgisi barcha transport vositalarining shu yo''nalishda kirishini taqiqlaydi. Faqat belgilangan marshrut bo''yicha harakatlanuvchi yo''nalishli transport vositalari (avtobus, trolleybus) bundan mustasno.',
    'O''zbekiston YHQ, 3.1 taqiqlovchi belgisi',
    null,
    '/question-images/sign-no-entry-3-1.svg',
    true,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111144',
    44,
    '22222222-2222-4222-8222-222222222207',
    'Taqiqlovchi belgilar',
    'Rasmdagi 3.27 «To''xtash taqiqlangan» belgisi (ko''k doirada ikkita qizil chiziq) nimani taqiqlaydi?',
    '3.27 belgisi ta''sir zonasida transport vositalarining ham qisqa muddatli to''xtashini, ham uzoqroq to''xtab turishini taqiqlaydi (belgi faqat o''rnatilgan yo''l tomonida amal qiladi, yo''nalishli transport vositalari bekatda to''xtashi mustasno).',
    'O''zbekiston YHQ, 3.27 taqiqlovchi belgisi',
    null,
    '/question-images/sign-no-stopping-3-27.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111145',
    45,
    '22222222-2222-4222-8222-222222222207',
    'Taqiqlovchi belgilar',
    'Rasmdagi 3.28 «To''xtab turish taqiqlangan» belgisi (ko''k doirada bitta qizil chiziq) ta''sir zonasida yo''lovchini tushirish uchun qisqa to''xtash mumkinmi?',
    'Ha, 3.28 belgisi faqat to''xtab turishni (5 daqiqadan ortiq) taqiqlaydi. Yo''lovchilarni tushirish/chiqarish yoki 5 daqiqagacha qisqa to''xtashga ushbu belgi ta''sir zonasida ruxsat beriladi.',
    'O''zbekiston YHQ, 3.28 taqiqlovchi belgisi',
    null,
    '/question-images/sign-no-parking-3-28.svg',
    true,
    'medium'
  ),

  -- Ogohlantiruvchi va buyuruvchi belgilar (46-48)
  (
    '11111111-1111-4111-8111-111111111146',
    46,
    '22222222-2222-4222-8222-222222222208',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Rasmda ko''rsatilgan 1.21 «Bolalar» ogohlantiruvchi belgisi nimani bildiradi va haydovchidan nimani talab qiladi?',
    '1.21 belgisi bolalar muassasasi (maktab, bog''cha, oromgoh) yaqinidagi yo''lga bolalar chiqib qolishi ehtimoli borligidan ogohlantiradi. Haydovchi tezlikni pasaytirib, yuqori hushyorlik bilan harakatlanishi kerak.',
    'O''zbekiston YHQ, 1.21 ogohlantiruvchi belgisi',
    null,
    '/question-images/sign-children-1-21.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111147',
    47,
    '22222222-2222-4222-8222-222222222208',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Chorrahaning bevosita oldiga o''rnatilgan rasmdagi 4.1.1 «To''g''riga harakatlanish» buyuruvchi belgisi haydovchiga qanday harakatni buyuradi?',
    '4.1.1 belgisi chorrahaning oldida o''rnatilganda faqat o''sha qatnov qismlari kesishmasida faqat to''g''riga harakatlanishga ruxsat beradi — o''ngga, chapga burilish va qayrilib olish taqiqlanadi.',
    'O''zbekiston YHQ, 4.1.1 buyuruvchi belgisi',
    null,
    '/question-images/sign-straight-only-4-1-1.svg',
    true,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111148',
    48,
    '22222222-2222-4222-8222-222222222208',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Aholi punktlaridan tashqaridagi yo''llarda ogohlantiruvchi uchburchak belgilar (1-guruh) xavfli yo''l qismi boshlanishidan odatda qancha masofa oldin o''rnatiladi?',
    'Aholi punktlaridan tashqarida tezlik yuqoriroq bo''lgani uchun ogohlantiruvchi belgilar haydovchi oldindan chora ko''rishi uchun xavfli qismdan 150–300 metr oldin o''rnatiladi (aholi punktlarida 50–100 metr).',
    'O''zbekiston YHQ, ogohlantiruvchi belgilar bo''limi',
    null,
    null,
    true,
    'medium'
  ),

  -- Piyodalar, jamoat transporti va temir yo'l (49-54)
  (
    '11111111-1111-4111-8111-111111111149',
    49,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Tartibga solinmagan piyodalar o''tish joyiga yaqinlashayotgan haydovchi o''tish joyidan o''tayotgan piyodani ko''rganda qanday harakat qilishi shart?',
    'Haydovchi tartibga solinmagan piyodalar o''tish joyidan yo''lni kesib o''tayotgan yoki qatnov qismiga qadam qo''ygan piyodalarni o''tkazib yuborish uchun tezlikni kamaytirishi yoki to''xtashi shart.',
    'O''zbekiston YHQ, piyodalar o''tish joylaridan o''tish qoidasi',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111150',
    50,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Tartibga solinmagan piyodalar o''tish joyi oldida qo''shni bo''lakdagi transport vositasi sekinlashsa yoki to''xtasa, boshqa bo''lakdagi haydovchi nima qilishi kerak?',
    'Qo''shni avtomobil piyodani to''sib qo''yishi mumkin. Shu sababli boshqa bo''lakdagi haydovchi ham o''tish joyida piyoda yo''qligiga to''liq ishonch hosil qilgandan keyingina harakatni davom ettirishi shart.',
    'O''zbekiston YHQ, piyodalar o''tish joylaridan o''tish qoidasi',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111151',
    51,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Aholi punktlarida maxsus belgilangan bekatdan harakatni boshlayotgan yo''nalishli avtobusga haydovchilar yo''l berishi shartmi?',
    'Ha, aholi punktlarida haydovchilar belgilangan bekatdan jo''nab ketayotgan yo''nalishli transport vositalariga (avtobus, trolleybus) yo''l berishlari shart. O''z navbatida avtobus haydovchisi ham unga yo''l berilayotganiga ishonch hosil qilishi kerak.',
    'O''zbekiston YHQ, yo''nalishli transport vositalari ustuvorligi',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111152',
    52,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Temir yo''l kesishmasida shlagbaum ochiq turgan bo''lsa-da, kesishma svetoforining qizil chirog''i yonib tursa, haydovchi temir yo''ldan o''tishi mumkinmi?',
    'Yo''q, shlagbaum holatidan qat''i nazar, svetoforning taqiqlovchi qizil ishorasida, shlagbaum tushayotganda yoki poyezd ko''rinib turgan paytda temir yo''l kesishmasiga kirish qat''iyan taqiqlanadi.',
    'O''zbekiston YHQ, temir yo''l kesishmalaridan o''tish qoidalari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111153',
    53,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    'Ko''k yoki ko''k-qizil yalt-yult etuvchi mayoqchasi hamda maxsus tovushli signali (sirena) yoqilgan tezkor xizmat avtomobili yaqinlashganda haydovchi nima qilishi shart?',
    'Haydovchi bunday maxsus transport vositasining to''siqsiz o''tib ketishi uchun zudlik bilan yo''l berishi (imkon qadar o''ng chetga olib, kerak bo''lsa to''xtashi) shart.',
    'O''zbekiston YHQ, maxsus ishoralardan foydalanish bo''limi',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111154',
    54,
    '22222222-2222-4222-8222-222222222209',
    'Piyodalar, jamoat transporti va temir yo''l',
    '5.38 «Turar joy dahasi» belgisi bilan belgilangan hududda transport vositalari va piyodalar o''rtasida kim ustunlikka ega?',
    'Turar joy dahalarida piyodalar ustunlikka ega — ular piyodalar yo''lkasida ham, qatnov qismida ham harakatlanishlari mumkin. Haydovchilar ularga yo''l berishlari va 20 km/soatdan yuqori tezlikda yurmasliklari shart.',
    'O''zbekiston YHQ, turar joy dahalarida harakatlanish',
    null,
    null,
    false,
    'easy'
  ),

  -- Xavfsizlik, chiroqlar va texnik holat (55-60)
  (
    '11111111-1111-4111-8111-111111111155',
    55,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Konstruksiyasida xavfsizlik kamari ko''zda tutilgan yengil avtomobilda harakatlanish vaqtida kimlar xavfsizlik kamarini taqishi shart?',
    'O''zbekiston YHQga muvofiq, harakatni boshlashdan oldin haydovchi hamda old o''rindiqdagi yo''lovchi xavfsizlik kamarini taqishi majburiy (shuningdek orqa o''rindiqdagi yo''lovchilarga ham xavfsizlik uchun taqish tavsiya etiladi).',
    'O''zbekiston YHQ, haydovchining umumiy majburiyatlari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111156',
    56,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Transport vositasini boshqarish vaqtida telefondan qanday shart bilan foydalanishga ruxsat beriladi?',
    'Harakat vaqtida telefonni qo''lda ushlab gaplashish yoki xabar yozish taqiqlanadi. Faqat qo''llarni ishlatmasdan so''zlashuv olib borish imkonini beruvchi qurilma (garnitura, Bluetooth/hands-free) orqali foydalanish mumkin.',
    'O''zbekiston YHQ, haydovchiga taqiqlangan harakatlar',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111157',
    57,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Sutkaning qorong''i vaqtida qarama-qarshi yo''nalishdan kelayotgan transport vositasiga kamida necha metr qolganda uzoqni yorituvchi chiroqni yaqinni yorituvchi chiroqqa o''tkazish shart?',
    'Qarama-qarshi haydovchining ko''zini qamashtirmaslik uchun uzoqni yorituvchi chiroq kamida 150 metr masofa qolganda (yoki qarama-qarshi haydovchi chiroqlarini yoqib-o''chirib so''rasa, undan ham uzoqroq masofada) yaqinni yorituvchi chiroqqa o''tkazilishi shart.',
    'O''zbekiston YHQ, tashqi yoritish asboblaridan foydalanish',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111158',
    58,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Yo''l-transport hodisasi yoki majburiy to''xtash yuz berganda avariya sababli to''xtash belgisi (qizil uchburchak) transport vositasidan kamida qancha masofada o''rnatiladi?',
    'Boshqa haydovchilarni xavfdan o''z vaqtida ogohlantirish uchun avariya to''xtash belgisi aholi punktlarida kamida 15 metr, aholi punktlaridan tashqarida esa kamida 30 metr masofada o''rnatilishi shart.',
    'O''zbekiston YHQ, avariya ishorasi va to''xtash belgisini qo''llash',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111159',
    59,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Quyidagi qaysi texnik nosozlik aniqlanganda transport vositasida hatto ta''mirlash joyigacha ham o''z yurishi bilan harakatlanish qat''iyan taqiqlanadi?',
    'Ishchi tormoz tizimi yoki rul boshqaruvi ishlamay qolganda transport vositasini boshqarib bo''lmaydi. Shu sababli bunday nosozlikda harakatni davom ettirish qat''iyan taqiqlanadi (faqat evakuator yoki qattiq shatak orqali olib ketiladi).',
    'O''zbekiston YHQ, transport vositalaridan foydalanishni taqiqlovchi nosozliklar',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111160',
    60,
    '22222222-2222-4222-8222-222222222210',
    'Xavfsizlik, chiroqlar va texnik holat',
    'Sutkaning yorug'' vaqtida yoritilgan tunnelga kirganda haydovchi qaysi yoritish chiroqlarini yoqishi shart?',
    'Tunnellarda yorug''lik keskin o''zgargani uchun sutkaning istalgan vaqtida va tunnel sun''iy yoritilgan-yoritilmaganidan qat''i nazar, yaqinni yoki uzoqni yorituvchi faralarni yoqish shart.',
    'O''zbekiston YHQ, tashqi yoritish asboblaridan foydalanish',
    null,
    null,
    false,
    'easy'
  )
on conflict (order_index) do update set
  category_id = excluded.category_id,
  topic_title = excluded.topic_title,
  question_text = excluded.question_text,
  explanation_text = excluded.explanation_text,
  rule_reference = excluded.rule_reference,
  illustration_key = excluded.illustration_key,
  image_url = excluded.image_url,
  is_road_sign = excluded.is_road_sign,
  difficulty = excluded.difficulty,
  updated_at = now();

-- ============================================================================
-- 3. 40 TA YANGI SAVOLNING JAVOB VARIANTLARI
-- ============================================================================

insert into public.question_options (question_id, option_label, option_text, is_correct)
values
  -- Savol 21
  ('11111111-1111-4111-8111-111111111121', 'A', 'O''zaro o''ng qo''l (o''ngdan kelayotgan transportga yo''l berish) qoidasiga', true),
  ('11111111-1111-4111-8111-111111111121', 'B', 'To''g''riga ketayotgan haydovchi doimo birinchi o''tadi', false),
  ('11111111-1111-4111-8111-111111111121', 'C', 'Chapdan kelayotgan avtomobil birinchi o''tadi', false),
  ('11111111-1111-4111-8111-111111111121', 'D', 'Tezligi yuqori bo''lgan avtomobil birinchi o''tadi', false),
  -- Savol 22
  ('11111111-1111-4111-8111-111111111122', 'A', 'O''ng tomondan kelayotgan yengil avtomobil', false),
  ('11111111-1111-4111-8111-111111111122', 'B', 'Tramvay (harakat yo''nalishidan qat''i nazar)', true),
  ('11111111-1111-4111-8111-111111111122', 'C', 'Qaysi transport chorrahaga oldin yetib kelsa o''shasi', false),
  ('11111111-1111-4111-8111-111111111122', 'D', 'Faqat to''g''riga ketayotgan yengil avtomobil', false),
  -- Savol 23
  ('11111111-1111-4111-8111-111111111123', 'A', 'Ha, yashil chiroq har doim chorrahaga kirishga ruxsat beradi', false),
  ('11111111-1111-4111-8111-111111111123', 'B', 'Yo''q, ko''ndalang harakatga to''siq hosil bo''ladigan bo''lsa chorrahaga kirish taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111123', 'C', 'Faqat tovush signali berib kirish mumkin', false),
  ('11111111-1111-4111-8111-111111111123', 'D', 'Faqat o''ng bo''lakdan kirish mumkin', false),
  -- Savol 24
  ('11111111-1111-4111-8111-111111111124', 'A', 'Ha, harakat yo''nalishidan qat''i nazar asosiy yo''ldagi barcha transportga yo''l berishi shart', true),
  ('11111111-1111-4111-8111-111111111124', 'B', 'Yo''q, o''ngga burilishda yo''l berish shart emas', false),
  ('11111111-1111-4111-8111-111111111124', 'C', 'Faqat asosiy yo''lda yuk mashinasi bo''lsa yo''l beradi', false),
  ('11111111-1111-4111-8111-111111111124', 'D', 'Faqat tungi vaqtda yo''l berishi shart', false),
  -- Savol 25
  ('11111111-1111-4111-8111-111111111125', 'A', '90 km/soat', false),
  ('11111111-1111-4111-8111-111111111125', 'B', '100 km/soat', false),
  ('11111111-1111-4111-8111-111111111125', 'C', '110 km/soat', true),
  ('11111111-1111-4111-8111-111111111125', 'D', '130 km/soat', false),
  -- Savol 26
  ('11111111-1111-4111-8111-111111111126', 'A', '20 km/soat', false),
  ('11111111-1111-4111-8111-111111111126', 'B', '30 km/soat', true),
  ('11111111-1111-4111-8111-111111111126', 'C', '40 km/soat', false),
  ('11111111-1111-4111-8111-111111111126', 'D', '50 km/soat', false),
  -- Savol 27
  ('11111111-1111-4111-8111-111111111127', 'A', '40 km/soat', false),
  ('11111111-1111-4111-8111-111111111127', 'B', '50 km/soat', true),
  ('11111111-1111-4111-8111-111111111127', 'C', '60 km/soat', false),
  ('11111111-1111-4111-8111-111111111127', 'D', '70 km/soat', false),
  -- Savol 28
  ('11111111-1111-4111-8111-111111111128', 'A', 'Faqat yo''l belgisidagi raqamni hisobga olish kifoya', false),
  ('11111111-1111-4111-8111-111111111128', 'B', 'Harakat jadalligi, ob-havo, ko''rinish va transport holatini hisobga olib xavfsiz tezlikni tanlashi shart', true),
  ('11111111-1111-4111-8111-111111111128', 'C', 'Faqat yonilg''i sarfini hisobga olishi kerak', false),
  ('11111111-1111-4111-8111-111111111128', 'D', 'Oldindagi mashina tezligidan past bo''lmasligi kerak', false),
  -- Savol 29
  ('11111111-1111-4111-8111-111111111129', 'A', '5 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111129', 'B', '10 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111129', 'C', '15 metrdan kam masofada', true),
  ('11111111-1111-4111-8111-111111111129', 'D', '30 metrdan kam masofada', false),
  -- Savol 30
  ('11111111-1111-4111-8111-111111111130', 'A', '2 metrdan kam bo''lsa', false),
  ('11111111-1111-4111-8111-111111111130', 'B', '3 metrdan kam bo''lsa', true),
  ('11111111-1111-4111-8111-111111111130', 'C', '5 metrdan kam bo''lsa', false),
  ('11111111-1111-4111-8111-111111111130', 'D', '7 metrdan kam bo''lsa', false),
  -- Savol 31
  ('11111111-1111-4111-8111-111111111131', 'A', 'Ha, avariya chiroqlarini yoqib to''xtash mumkin', false),
  ('11111111-1111-4111-8111-111111111131', 'B', 'Yo''q, bir yo''nalishda 3 tadan kam bo''lakli ko''prik, estakada va yo''l o''tkazgichlarda hamda ularning ostida to''xtash taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111131', 'C', 'Faqat tungi vaqtda ruxsat beriladi', false),
  ('11111111-1111-4111-8111-111111111131', 'D', 'Faqat yengil avtomobillarga ruxsat beriladi', false),
  -- Savol 32
  ('11111111-1111-4111-8111-111111111132', 'A', '1 daqiqagacha', false),
  ('11111111-1111-4111-8111-111111111132', 'B', '5 daqiqagacha', true),
  ('11111111-1111-4111-8111-111111111132', 'C', '10 daqiqagacha', false),
  ('11111111-1111-4111-8111-111111111132', 'D', '15 daqiqagacha', false),
  -- Savol 33
  ('11111111-1111-4111-8111-111111111133', 'A', 'Svetofor chiroqlariga', false),
  ('11111111-1111-4111-8111-111111111133', 'B', 'Tartibga soluvchining (YPX xodimining) ishoralariga', true),
  ('11111111-1111-4111-8111-111111111133', 'C', 'Imtiyoz yo''l belgilariga', false),
  ('11111111-1111-4111-8111-111111111133', 'D', 'O''ng qo''l qoidasiga', false),
  -- Savol 34
  ('11111111-1111-4111-8111-111111111134', 'A', 'To''g''riga va o''ngga harakatlanishlari mumkin', false),
  ('11111111-1111-4111-8111-111111111134', 'B', 'Harakatlanish taqiqlanadi — to''xtashlari shart', true),
  ('11111111-1111-4111-8111-111111111134', 'C', 'Faqat o''ngga burilishlari mumkin', false),
  ('11111111-1111-4111-8111-111111111134', 'D', 'Faqat chapga burilishlari mumkin', false),
  -- Savol 35
  ('11111111-1111-4111-8111-111111111135', 'A', 'Faqat to''g''riga', false),
  ('11111111-1111-4111-8111-111111111135', 'B', 'Faqat o''ngga', false),
  ('11111111-1111-4111-8111-111111111135', 'C', 'Barcha yo''nalishlarda (to''g''riga, o''ngga, chapga va qayrilib olish)', true),
  ('11111111-1111-4111-8111-111111111135', 'D', 'Harakatlanish taqiqlanadi', false),
  -- Savol 36
  ('11111111-1111-4111-8111-111111111136', 'A', 'Ha, chorraha bo''sh bo''lsa harakatni boshlash mumkin', false),
  ('11111111-1111-4111-8111-111111111136', 'B', 'Yo''q, bu taqiqlovchi ishora bo''lib, faqat yashil chiroq yongach harakatlanish mumkin', true),
  ('11111111-1111-4111-8111-111111111136', 'C', 'Faqat o''ngga burilayotgan mashinalar yurishi mumkin', false),
  ('11111111-1111-4111-8111-111111111136', 'D', 'Faqat jamoat transporti harakatni boshlashi mumkin', false),
  -- Savol 37
  ('11111111-1111-4111-8111-111111111137', 'A', 'Qarama-qarshi bo''lak bo''sh ekaniga, orqadan quvib o''tilmayotganiga va o''z bo''lagiga xavfsiz qayta olishiga', true),
  ('11111111-1111-4111-8111-111111111137', 'B', 'Faqat oldindagi avtomobil tezligi 60 km/soatdan past ekaniga', false),
  ('11111111-1111-4111-8111-111111111137', 'C', 'Faqat burilish chirog''ini yoqishning o''zi yetarli', false),
  ('11111111-1111-4111-8111-111111111137', 'D', 'Faqat tovush signali berilganiga', false),
  -- Savol 38
  ('11111111-1111-4111-8111-111111111138', 'A', '50 metrdan kam bo''lganda', false),
  ('11111111-1111-4111-8111-111111111138', 'B', '100 metrdan kam bo''lganda', true),
  ('11111111-1111-4111-8111-111111111138', 'C', '150 metrdan kam bo''lganda', false),
  ('11111111-1111-4111-8111-111111111138', 'D', '200 metrdan kam bo''lganda', false),
  -- Savol 39
  ('11111111-1111-4111-8111-111111111139', 'A', 'Ha, avariya chirog''ini yoqib orqaga yurish mumkin', false),
  ('11111111-1111-4111-8111-111111111139', 'B', 'Yo''q, chorrahalarda orqaga harakatlanish qat''iyan taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111139', 'C', 'Faqat boshqa mashinalar bo''lmaganda ruxsat beriladi', false),
  ('11111111-1111-4111-8111-111111111139', 'D', 'Faqat 5 metrgacha orqaga yurish mumkin', false),
  -- Savol 40
  ('11111111-1111-4111-8111-111111111140', 'A', 'Istalgan bo''lakdan burilish mumkin', false),
  ('11111111-1111-4111-8111-111111111140', 'B', 'Tegishli chetki holatni (o''ngga — o''ng chetki, chapga/qayrilishga — chap chetki bo''lakni)', true),
  ('11111111-1111-4111-8111-111111111140', 'C', 'Har doim o''rta bo''lakni', false),
  ('11111111-1111-4111-8111-111111111140', 'D', 'Qarama-qarshi bo''lak chetini', false),
  -- Savol 41
  ('11111111-1111-4111-8111-111111111141', 'A', 'Tartibga solinmagan chorrahalardan birinchi bo''lib o''tish huquqini (imtiyozni)', true),
  ('11111111-1111-4111-8111-111111111141', 'B', 'Asosiy yo''l tugaganini va to''xtash majburiyligini', false),
  ('11111111-1111-4111-8111-111111111141', 'C', 'Tezlikni istalgancha oshirish huquqini', false),
  ('11111111-1111-4111-8111-111111111141', 'D', 'Piyodalarga yo''l bermasdan o''tish huquqini', false),
  -- Savol 42
  ('11111111-1111-4111-8111-111111111142', 'A', 'Birinchi bo''lib tor yo''l qismidan o''tib ketishi kerak', false),
  ('11111111-1111-4111-8111-111111111142', 'B', 'Xalaqit beradigan bo''lsa, tor qismga kirmasdan qarama-qarshi transportga yo''l berishi shart', true),
  ('11111111-1111-4111-8111-111111111142', 'C', 'Faqat yuk mashinalariga yo''l beradi', false),
  ('11111111-1111-4111-8111-111111111142', 'D', 'Tovush signali berib tezlikni oshiradi', false),
  -- Savol 43
  ('11111111-1111-4111-8111-111111111143', 'A', 'Shu ko''chada yashovchi fuqarolarning yengil avtomobillariga', false),
  ('11111111-1111-4111-8111-111111111143', 'B', 'Faqat belgilangan marshrut bo''yicha yuruvchi yo''nalishli transport vositalariga', true),
  ('11111111-1111-4111-8111-111111111143', 'C', 'Barcha yengil avtomobillarga', false),
  ('11111111-1111-4111-8111-111111111143', 'D', 'Faqat taksi avtomobillariga', false),
  -- Savol 44
  ('11111111-1111-4111-8111-111111111144', 'A', 'Faqat tungi vaqtda to''xtab turishni', false),
  ('11111111-1111-4111-8111-111111111144', 'B', 'Ham to''xtashni, ham to''xtab turishni taqiqlaydi', true),
  ('11111111-1111-4111-8111-111111111144', 'C', 'Faqat yuk mashinalari harakatini', false),
  ('11111111-1111-4111-8111-111111111144', 'D', 'Faqat 5 daqiqadan ortiq to''xtab turishni', false),
  -- Savol 45
  ('11111111-1111-4111-8111-111111111145', 'A', 'Ha, 3.28 belgisi faqat to''xtab turishni taqiqlaydi, qisqa to''xtashga ruxsat beriladi', true),
  ('11111111-1111-4111-8111-111111111145', 'B', 'Yo''q, hatto bir soniyaga ham to''xtash taqiqlanadi', false),
  ('11111111-1111-4111-8111-111111111145', 'C', 'Faqat juft kunlarda to''xtash mumkin', false),
  ('11111111-1111-4111-8111-111111111145', 'D', 'Faqat avariya chiroqlari yoqilganda mumkin', false),
  -- Savol 46
  ('11111111-1111-4111-8111-111111111146', 'A', 'Oldinda bolalar muassasasi yaqinida yo''lga bolalar chiqib qolishi xavfidan ogohlantiradi', true),
  ('11111111-1111-4111-8111-111111111146', 'B', 'Piyodalar harakati taqiqlanganini bildiradi', false),
  ('11111111-1111-4111-8111-111111111146', 'C', 'Faqat maktab avtobuslari harakatlanishi mumkinligini bildiradi', false),
  ('11111111-1111-4111-8111-111111111146', 'D', 'Bolalar o''yin maydonchasida to''xtab turish joyi borligini', false),
  -- Savol 47
  ('11111111-1111-4111-8111-111111111147', 'A', 'Faqat to''g''riga harakatlanishni (o''ngga, chapga burilish va qayrilib olish taqiqlanadi)', true),
  ('11111111-1111-4111-8111-111111111147', 'B', 'To''g''riga va o''ngga burilishga ruxsat beradi', false),
  ('11111111-1111-4111-8111-111111111147', 'C', 'Bir tomonlama harakatli yo''l boshlanganini', false),
  ('11111111-1111-4111-8111-111111111147', 'D', 'Oldinda tik ko''tarilish borligini', false),
  -- Savol 48
  ('11111111-1111-4111-8111-111111111148', 'A', '50–100 metr oldin', false),
  ('11111111-1111-4111-8111-111111111148', 'B', '150–300 metr oldin', true),
  ('11111111-1111-4111-8111-111111111148', 'C', '500–600 metr oldin', false),
  ('11111111-1111-4111-8111-111111111148', 'D', 'Bevosita xavfli joyning o''zida', false),
  -- Savol 49
  ('11111111-1111-4111-8111-111111111149', 'A', 'Tovush signali berib piyodani ogohlantiradi va o''tib ketadi', false),
  ('11111111-1111-4111-8111-111111111149', 'B', 'Tezlikni kamaytirishi yoki to''xtab piyodaga yo''l berishi shart', true),
  ('11111111-1111-4111-8111-111111111149', 'C', 'Faqat bolalar va keksalar o''tayotganda to''xtaydi', false),
  ('11111111-1111-4111-8111-111111111149', 'D', 'Piyodani aylanib o''tib harakatni davom ettiradi', false),
  -- Savol 50
  ('11111111-1111-4111-8111-111111111150', 'A', 'Tezlikni pasaytirmasdan o''z bo''lagida o''tib ketadi', false),
  ('11111111-1111-4111-8111-111111111150', 'B', 'O''tish joyida piyoda yo''qligiga ishonch hosil qilmaguncha tezlikni pasaytirishi yoki to''xtashi shart', true),
  ('11111111-1111-4111-8111-111111111150', 'C', 'Tovush signali berib oldindagi avtomobilni quvib o''tadi', false),
  ('11111111-1111-4111-8111-111111111150', 'D', 'Faqat tungi vaqtda to''xtaydi', false),
  -- Savol 51
  ('11111111-1111-4111-8111-111111111151', 'A', 'Ha, aholi punktlarida belgilangan bekatdan jo''nayotgan yo''nalishli transportga yo''l berish shart', true),
  ('11111111-1111-4111-8111-111111111151', 'B', 'Yo''q, avtobus doimo barcha mashinalarni o''tkazib yuborishi kerak', false),
  ('11111111-1111-4111-8111-111111111151', 'C', 'Faqat tirbandlik vaqtida yo''l beriladi', false),
  ('11111111-1111-4111-8111-111111111151', 'D', 'Faqat chap bo''lak bo''sh bo''lsa yo''l beriladi', false),
  -- Savol 52
  ('11111111-1111-4111-8111-111111111152', 'A', 'Ha, agar poyezd ko''rinmasa va shlagbaum ochiq bo''lsa o''tish mumkin', false),
  ('11111111-1111-4111-8111-111111111152', 'B', 'Yo''q, qizil chiroq yonganda shlagbaum holatidan qat''i nazar kesishmaga kirish taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111152', 'C', 'Faqat tezlikni oshirib tez o''tib ketish mumkin', false),
  ('11111111-1111-4111-8111-111111111152', 'D', 'Faqat yengil avtomobillar o''tishi mumkin', false),
  -- Savol 53
  ('11111111-1111-4111-8111-111111111153', 'A', 'Tezlikni oshirib uning oldidan chiqib ketishi kerak', false),
  ('11111111-1111-4111-8111-111111111153', 'B', 'Uning to''siqsiz o''tishi uchun yo''l berishi (kerak bo''lsa o''ngga olib to''xtashi) shart', true),
  ('11111111-1111-4111-8111-111111111153', 'C', 'Faqat chorrahada yo''l beradi', false),
  ('11111111-1111-4111-8111-111111111153', 'D', 'Avariya chiroqlarini yoqib o''z bo''lagida yuraveradi', false),
  -- Savol 54
  ('11111111-1111-4111-8111-111111111154', 'A', 'Yengil avtomobillar', false),
  ('11111111-1111-4111-8111-111111111154', 'B', 'Piyodalar (ular qatnov qismida ham harakatlanish huquqiga ega)', true),
  ('11111111-1111-4111-8111-111111111154', 'C', 'Faqat shu uyda yashovchi haydovchilar', false),
  ('11111111-1111-4111-8111-111111111154', 'D', 'Ustunlik teng taqsimlanadi', false),
  -- Savol 55
  ('11111111-1111-4111-8111-111111111155', 'A', 'Faqat shahar tashqarisida haydovchi taqishi shart', false),
  ('11111111-1111-4111-8111-111111111155', 'B', 'Haydovchi hamda old o''rindiqdagi yo''lovchi harakatni boshlashdan oldin taqishi shart', true),
  ('11111111-1111-4111-8111-111111111155', 'C', 'Faqat tezlik 60 km/soatdan oshganda taqiladi', false),
  ('11111111-1111-4111-8111-111111111155', 'D', 'Aholi punktlarida kamar taqish ixtiyoriy', false),
  -- Savol 56
  ('11111111-1111-4111-8111-111111111156', 'A', 'Qo''lda ushlab qisqa suhbatlashish mumkin', false),
  ('11111111-1111-4111-8111-111111111156', 'B', 'Faqat qo''llarni ishlatmasdan so''zlashish imkonini beruvchi qurilma (Bluetooth/hands-free) orqali', true),
  ('11111111-1111-4111-8111-111111111156', 'C', 'Faqat svetoforda sekin yurayotganda ruxsat beriladi', false),
  ('11111111-1111-4111-8111-111111111156', 'D', 'Harakat paytida hatto garnitura orqali ham taqiqlanadi', false),
  -- Savol 57
  ('11111111-1111-4111-8111-111111111157', 'A', 'Kamida 50 metr qolganda', false),
  ('11111111-1111-4111-8111-111111111157', 'B', 'Kamida 100 metr qolganda', false),
  ('11111111-1111-4111-8111-111111111157', 'C', 'Kamida 150 metr qolganda', true),
  ('11111111-1111-4111-8111-111111111157', 'D', 'Kamida 300 metr qolganda', false),
  -- Savol 58
  ('11111111-1111-4111-8111-111111111158', 'A', 'Aholi punktida 5 m, tashqarida 15 m', false),
  ('11111111-1111-4111-8111-111111111158', 'B', 'Aholi punktida kamida 15 m, tashqarida kamida 30 m', true),
  ('11111111-1111-4111-8111-111111111158', 'C', 'Har ikki joyda kamida 10 m', false),
  ('11111111-1111-4111-8111-111111111158', 'D', 'Aholi punktida 30 m, tashqarida 50 m', false),
  -- Savol 59
  ('11111111-1111-4111-8111-111111111159', 'A', 'Salon chirog''i yonmaganda', false),
  ('11111111-1111-4111-8111-111111111159', 'B', 'Ishchi tormoz tizimi yoki rul boshqaruvi ishlamay qolganda', true),
  ('11111111-1111-4111-8111-111111111159', 'C', 'Spidometr ko''rsatkichi biroz xato ishlaganda', false),
  ('11111111-1111-4111-8111-111111111159', 'D', 'Kunduzi orqa gabarit chirog''i kuyib qolganda', false),
  -- Savol 60
  ('11111111-1111-4111-8111-111111111160', 'A', 'Yoritilgan tunnelda kunduzi chiroq yoqish shart emas', false),
  ('11111111-1111-4111-8111-111111111160', 'B', 'Yaqinni yoki uzoqni yorituvchi faralarni yoqish shart', true),
  ('11111111-1111-4111-8111-111111111160', 'C', 'Faqat avariya chiroqlarini yoqish kerak', false),
  ('11111111-1111-4111-8111-111111111160', 'D', 'Faqat tuman chiroqlarini yoqish kifoya', false)
on conflict (question_id, option_label) do update set
  option_text = excluded.option_text,
  is_correct = excluded.is_correct;
