# SPRINT SHABLON — yangi sprint qanday ochiladi

Bu fayl nusxa olish uchun. Yangi sprint kerak bo'lganda shuni `SPRINT-N-nom.md` deb
ko'chiring va to'ldiring.

## Sprint ochish ritmi

1. **Yangi chatda continue buyrug'ini chaqiring** — u tugamagan sprintni, Handoff'ni va
   qolgan tasklarni o'zi topadi. Qo'lda bo'lsa: "SPRINT-N faylini o'qi, Handoff'dan davom et".
2. **Reja rejimi** (Claude Code: Plan Mode, Antigravity: Planning) — qurishdan oldin rejani ko'ring va tasdiqlang.
3. **Quring** — tasklarni tartib bilan bajaring, birdan hammasini emas.
4. **Tekshiring** — qabul mezonini o'z ko'zingiz bilan tekshiring.
5. **Commit qiling** — "commit qil" deng. Reporter hisobot va handoffni o'zi yozadi.

Bitta sprint = bitta sessiya bo'lishi shart emas. Sessiya tugasa, keyingisi
**Handoff** bo'limidan boshlanadi. Umumiy holatni `progress.html` sahifasida ko'rasiz —
u har commit va push oldidan o'zi yangilanadi (qo'lda: progress buyrug'i).

## Bo'sh shablon

    # SPRINT N — nom

    **Maqsad:** bitta jumla.

    **Savol:** shu sprint javob beradigan savol.

    ## Tasklar

    - [ ] task 1
    - [ ] task 2
    - [ ] task 3

    ## Qabul mezoni

    - ko'z bilan ko'riladigan natija
    - ...

    ## Hisobot

    <!-- reporter to'ldiradi -->

    ## Handoff

    <!-- reporter to'ldiradi -->

## Task yozish qoidasi

Har task ko'rinadigan natija bersin.

- Yomon: "Backend qur"
- Yaxshi: "Bron yaratish API yo'li: POST /api/bronlar — sana va mashina id qabul qiladi"

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
