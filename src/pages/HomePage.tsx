import { AlertCircle, BookOpen, CheckCircle2, Play, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface HomePageProps {
  onStartQuiz: () => void;
}

export function HomePage({ onStartQuiz }: HomePageProps) {
  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      {/* Asosiy kirish kartasi */}
      <section className="surface-card rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_280px] lg:gap-8">
          <div className="flex flex-col gap-4">
            <span
              className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--asosiy-yumshoq)',
                color: 'var(--asosiy-matn)',
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              O&apos;zbekiston YHQ o&apos;quv simulyatori
            </span>

            <h1 className="text-[26px] leading-[1.2] font-extrabold tracking-tight sm:text-[32px]">
              YHQ qoidalarini tushunib o&apos;rganing va imtihondan birinchi urinishda o&apos;ting
            </h1>

            <p
              className="max-w-[60ch] text-[15px] leading-relaxed sm:text-base"
              style={{ color: 'var(--matn-ikkinchi)' }}
            >
              Javoblarni shunchaki yodlab olmang. Har bir test yakunida to&apos;g&apos;ri va noto&apos;g&apos;ri
              javoblaringiz hamda har bir savol bo&apos;yicha aniq YHQ qoida izohini oling.
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={onStartQuiz}
                className="btn-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
              >
                <Play className="h-[18px] w-[18px] fill-current" />
                Testni boshlash
              </button>
            </div>
          </div>

          {/* Sinov kesimi ma'lumot kartasi */}
          <div
            className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-semibold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                Sinov testi
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--muvaffaqiyat-fon)',
                  color: 'var(--muvaffaqiyat)',
                }}
              >
                Bepul
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-xl border p-3"
                style={{
                  backgroundColor: 'var(--sirt)',
                  borderColor: 'var(--chegara)',
                }}
              >
                <div className="font-[Nunito] text-2xl font-extrabold">4</div>
                <div className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  YHQ savoli
                </div>
              </div>
              <div
                className="rounded-xl border p-3"
                style={{
                  backgroundColor: 'var(--sirt)',
                  borderColor: 'var(--chegara)',
                }}
              >
                <div className="font-[Nunito] text-2xl font-extrabold">100%</div>
                <div className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  Qoida izohi
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
              Savollar va urinish natijalari Supabase ma&apos;lumotlar bazasi bilan ishlaydi.
            </p>
          </div>
        </div>

        {/* Supabase .env eslatmasi (faqat ulanmagan bo'lsa ko'rinadi) */}
        {!isSupabaseConfigured && (
          <div
            className="mt-6 flex items-start gap-3 rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
            }}
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--urgu)' }} />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold" style={{ color: 'var(--urgu)' }}>
                Supabase ulanishi hali sozlanmagan
              </p>
              <p className="mt-1" style={{ color: 'var(--matn)' }}>
                Loyiha ildizida <code className="font-semibold">.env</code> faylini yaratib{' '}
                <code>VITE_SUPABASE_URL</code> va <code>VITE_SUPABASE_ANON_KEY</code> qiymatlarini
                kiriting hamda <code>supabase/migrations/001_sprint1_kesim.sql</code> skriptini
                ishga tushiring.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Asosiy qiymat kartalari (3 ta ixcham afzallik) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card flex flex-col gap-2.5 rounded-2xl p-5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'var(--asosiy-yumshoq)',
              color: 'var(--asosiy-matn)',
            }}
          >
            <BookOpen className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-bold">Har savolda YHQ izohi</h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
            To&apos;g&apos;ri javob nega aynan shunday ekanini O&apos;zbekiston Yo&apos;l harakati qoidalariga
            tayanib sodda tilda tushuntiramiz.
          </p>
        </div>

        <div className="surface-card flex flex-col gap-2.5 rounded-2xl p-5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'var(--muvaffaqiyat-fon)',
              color: 'var(--muvaffaqiyat)',
            }}
          >
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-bold">Natija bazada saqlanadi</h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
            Testni yakunlaganingizda javoblaringiz va ballingiz Supabase bazasiga yoziladi va
            batafsil tahlil chiqadi.
          </p>
        </div>

        <div className="surface-card flex flex-col gap-2.5 rounded-2xl p-5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              color: 'var(--urgu)',
            }}
          >
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-bold">Ko&apos;zga qulay muhit</h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
            Telefon va kompyuterga moslashgan, yorug&apos; hamda kechki mashg&apos;ulotlar uchun tungi
            rejim bilan ishlaydi.
          </p>
        </div>
      </section>
    </main>
  );
}
