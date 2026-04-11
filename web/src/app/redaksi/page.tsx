// app/redaksi/page.tsx
import Navbar from '@/components/layout/Navbar'
import SiteFooter from '@/components/layout/SiteFooter'
import Container from '@/components/ui/Container'

export const metadata = {
  title: 'Redaksi | urgenz.blog',
  description: 'Struktur tim redaksi urgenz.blog',
}

const teamStructure = [
  { role: 'Founder', name: 'M. Irfan Aprilian Akbar' },
  { role: 'Co Founder', name: 'M. Hidayatullah' },
  { role: 'Direktur', name: 'Angga Liberty Pratama' },
  { role: 'Sekretaris', name: 'Mufida Septi Fazriyah' },
  { role: 'Bendahara', name: 'Wahyudi Seto Aji' },
  { role: 'Content Writer', name: 'Gerishah Bintang Siregar' },
  { role: 'SEO Specialist', name: 'Gabriel Omar Batistuta' },
  { role: 'Web Developer', name: 'Danar Zulfian Wirakusumah' },
]

export default function Page() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main className="py-16">
        <Container>
          <div className="mx-auto max-w-3xl">
            {/* Header */}
            <div className="text-center">
              <h1 className="text-3xl font-bold sm:text-4xl">
                Struktur Redaksi
              </h1>
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                Susunan tim inti urgenz.blog
              </p>
            </div>

            {/* List */}
            <div className="mt-10 divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-neutral-900">
              {teamStructure.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between px-6 py-4 hover:bg-neutral-50 dark:hover:bg-white/5"
                >
                  <span className="text-sm text-neutral-500">
                    {item.role}
                  </span>
                  <span className="text-sm font-semibold">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </main>

      <SiteFooter groups={[]} socialLinks={[]} />
    </div>
  )
}