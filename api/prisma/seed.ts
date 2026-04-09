import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env['DATABASE_URL'];

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

const BCRYPT_ROUNDS = 10;

type SeedUser = {
  email: string;
  password: string;
  username: string;
  fullName: string;
  role: Role;
  bio: string;
  avatarUrl?: string;
};

type CategoryBlueprint = {
  name: string;
  slug: string;
  description: string;
  topics: string[];
};

type SeedArticle = {
  title: string;
  slug: string;
  content: string;
  thumbnailUrl: string;
  tags: string[];
  categorySlug: string;
  createdAt: Date;
  publishedAt: Date;
  views: number;
  isFeatured?: boolean;
};

const USERS: SeedUser[] = [
  {
    email: 'superadmin@urgenz.com',
    password: '$2a$17$MK9iiZOre',
    username: 'superadmin',
    fullName: 'Super Admin Urgenz',
    role: Role.SUPERADMIN,
    bio: 'Mengelola strategi konten, kualitas editorial, dan governance platform.',
    avatarUrl: 'https://i.pravatar.cc/300?img=15',
  },
  {
    email: 'authordemo@urgenz.com',
    password: '$2a$17$MK9iiZOre',
    username: 'author',
    fullName: 'Author Urgenz',
    role: Role.AUTHOR,
    bio: 'Menulis artikel mendalam seputar teknologi, bisnis, dan gaya hidup.',
    avatarUrl: 'https://i.pravatar.cc/300?img=32',
  },
  {
    email: 'userdemo@urgenz.com',
    password: '$2a$17$MK9iiZOre',
    username: 'user',
    fullName: 'User Urgenz',
    role: Role.USER,
    bio: 'Pembaca aktif yang mengikuti insight terbaru dari urgenz.',
    avatarUrl: 'https://i.pravatar.cc/300?img=47',
  },
];

const CATEGORY_BLUEPRINTS: CategoryBlueprint[] = [
  {
    name: 'Teknologi',
    slug: 'teknologi',
    description: 'Insight produk digital, AI, otomasi, keamanan, dan tren platform.',
    topics: [
      'adopsi AI untuk tim kecil',
      'workflow no-code untuk bisnis',
      'keamanan data pada startup tahap awal',
      'optimasi performa aplikasi web',
      'arsitektur microservice yang sederhana',
      'strategi monitoring sistem real-time',
      'penggunaan API publik dengan aman',
      'pengembangan fitur berbasis feedback',
      'pemanfaatan cloud untuk scaling',
      'praktik code review yang efektif',
    ],
  },
  {
    name: 'Bisnis',
    slug: 'bisnis',
    description: 'Strategi pertumbuhan, validasi pasar, monetisasi, dan operasional.',
    topics: [
      'validasi ide produk sebelum launch',
      'pricing strategy untuk SaaS lokal',
      'membangun sales funnel dari nol',
      'retensi pelanggan pada produk digital',
      'framework pengukuran unit economics',
      'pengambilan keputusan berbasis data',
      'mengelola cash flow bisnis tumbuh',
      'kolaborasi lintas tim agar eksekusi cepat',
      'evaluasi channel marketing berbiaya rendah',
      'strategi ekspansi pasar bertahap',
    ],
  },
  {
    name: 'Lifestyle',
    slug: 'lifestyle',
    description: 'Produktivitas, kesehatan mental, dan rutinitas berkelanjutan.',
    topics: [
      'rutinitas pagi anti burnout',
      'manajemen fokus di era notifikasi',
      'digital detox tanpa kehilangan momentum',
      'membangun kebiasaan membaca konsisten',
      'olahraga ringan untuk pekerja remote',
      'meal prep praktis untuk minggu sibuk',
      'mengatur batas kerja dan hidup pribadi',
      'cara menjaga kualitas tidur saat deadline',
      'minimalisme digital untuk kreator',
      'ritual evaluasi mingguan yang realistis',
    ],
  },
  {
    name: 'Karier',
    slug: 'karier',
    description: 'Pengembangan kompetensi, personal branding, dan transisi peran.',
    topics: [
      'menyusun CV berbasis dampak kerja',
      'strategi interview untuk role senior',
      'membangun personal branding di LinkedIn',
      'negosiasi gaji tanpa kehilangan peluang',
      'transisi dari individual contributor ke lead',
      'membuat portfolio proyek yang meyakinkan',
      'belajar skill baru dengan roadmap 90 hari',
      'mengelola ekspektasi saat probation',
      'komunikasi lintas stakeholder untuk non-manager',
      'menentukan arah karier jangka menengah',
    ],
  },
  {
    name: 'Keuangan',
    slug: 'keuangan',
    description: 'Perencanaan finansial personal, investasi, dan manajemen risiko.',
    topics: [
      'menyusun anggaran bulanan yang realistis',
      'strategi dana darurat untuk freelancer',
      'dasar alokasi aset untuk pemula',
      'membaca laporan keuangan sederhana',
      'manajemen utang konsumtif secara sehat',
      'rencana keuangan pasangan muda',
      'simulasi target finansial 5 tahun',
      'evaluasi biaya hidup kota besar',
      'cara memilih instrumen investasi rendah risiko',
      'membangun disiplin menabung otomatis',
    ],
  },
  {
    name: 'Kesehatan',
    slug: 'kesehatan',
    description: 'Gaya hidup sehat, pencegahan, kebugaran, dan well-being harian.',
    topics: [
      'pola makan seimbang untuk pekerja kantoran',
      'latihan mobilitas 15 menit per hari',
      'manajemen stres dengan teknik napas',
      'kebiasaan kecil untuk jantung lebih sehat',
      'hidrasi optimal saat aktivitas tinggi',
      'membangun konsistensi olahraga mingguan',
      'screen time dan kesehatan mata',
      'mindful eating untuk kontrol porsi',
      'jadwal istirahat mikro saat bekerja',
      'rencana hidup sehat yang bisa dipertahankan',
    ],
  },
];

const TITLE_PATTERNS = [
  'Panduan Praktis %TOPIC% untuk 2026',
  'Strategi %TOPIC% yang Relevan untuk Tim Modern',
  'Langkah Nyata Meningkatkan %TOPIC% Tanpa Overhead Besar',
  'Playbook %TOPIC% untuk Eksekusi yang Konsisten',
  'Kesalahan Umum dalam %TOPIC% dan Cara Menghindarinya',
  'Framework Sederhana agar %TOPIC% Lebih Terukur',
  'Cara Membangun Sistem %TOPIC% yang Tahan Lama',
  'Checklist Mingguan untuk Menjaga %TOPIC% Tetap Stabil',
  'Studi Kasus: Dampak Nyata dari %TOPIC% pada Performa',
  'Rencana 30 Hari untuk Memperkuat %TOPIC%',
] as const;

const THUMBNAIL_VARIANTS = [
  'technology',
  'startup',
  'workspace',
  'analytics',
  'planning',
  'strategy',
  'productivity',
  'finance',
  'health',
  'lifestyle',
] as const;

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function toTag(text: string) {
  return slugify(text).replace(/-/g, '_').slice(0, 30);
}

function toTagRelationCreateInput(tags: string[]) {
  return tags
    .map((raw) => raw.toLowerCase().replace(/_/g, ' ').trim())
    .map((name) => ({ name, slug: slugify(name) }))
    .filter((tag) => Boolean(tag.name) && Boolean(tag.slug))
    .map((tag) => ({
      tag: {
        connectOrCreate: {
          where: { slug: tag.slug },
          create: {
            name: tag.name,
            slug: tag.slug,
          },
        },
      },
    }));
}

function buildIntro(category: CategoryBlueprint, topic: string) {
  return [
    `Artikel ini membahas ${topic} dengan konteks ${category.name.toLowerCase()} yang relevan untuk kondisi 2026.`,
    'Fokus utama ada pada strategi yang bisa langsung diuji, metrik yang bisa dipantau, dan risiko yang perlu diantisipasi sejak awal.',
    'Pendekatan yang dipakai mengutamakan eksekusi bertahap agar hasilnya konsisten, bukan sekadar optimasi sesaat.',
  ].join(' ');
}

function buildLongContent(
  category: CategoryBlueprint,
  topic: string,
  intro: string,
  index: number,
) {
  const sectionA = [
    `Dalam konteks ${category.name.toLowerCase()}, ${topic} sering dianggap sebagai inisiatif tambahan padahal dampaknya langsung ke kualitas hasil kerja harian.`,
    'Banyak tim gagal di tahap awal karena mencoba melompat ke tooling canggih tanpa memperbaiki alur dasar, definisi tujuan, dan pembagian peran.',
    'Akibatnya, keputusan operasional tidak konsisten, waktu eksekusi membengkak, dan evaluasi performa sulit dilakukan secara objektif.',
  ].join(' ');

  const sectionB = [
    'Langkah pertama yang terbukti efektif adalah menyepakati target mingguan yang konkret, bukan target abstrak seperti sekadar meningkatkan kualitas.',
    'Target harus diturunkan menjadi indikator yang terukur, misalnya kecepatan penyelesaian, penurunan revisi, atau peningkatan conversion pada kanal utama.',
    'Dengan indikator yang jelas, tim bisa menilai progres lebih cepat dan melakukan koreksi sebelum masalah melebar ke banyak area.',
  ].join(' ');

  const sectionC = [
    `Pada fase implementasi, buat rutinitas review pendek dua kali seminggu untuk mengecek apakah strategi ${topic} masih selaras dengan prioritas bisnis.`,
    'Review singkat namun rutin biasanya lebih efektif daripada evaluasi bulanan yang terlalu besar karena sinyal masalah sudah terlambat terlihat.',
    'Di fase ini, dokumentasi keputusan juga penting agar anggota tim baru dapat memahami konteks tanpa mengulang kesalahan yang sama.',
  ].join(' ');

  const sectionD = [
    'Studi kasus tim menengah menunjukkan bahwa perubahan kecil pada ritme kerja dapat menghasilkan dampak signifikan dalam 4 sampai 8 minggu.',
    'Perubahan tersebut biasanya meliputi standarisasi template kerja, pengurangan context switching, dan pemetaan prioritas berbasis nilai pengguna.',
    'Ketika disiplin ini terjaga, kualitas output naik secara gradual tetapi stabil, dan tim tidak mudah terganggu oleh tren jangka pendek.',
  ].join(' ');

  const sectionE = [
    `Sebagai penutup, ${topic} sebaiknya diperlakukan sebagai sistem yang terus disempurnakan, bukan proyek sekali jalan.`,
    'Mulailah dari ruang lingkup kecil, evaluasi dengan data sederhana, lalu scale setelah prosesnya terbukti berjalan konsisten.',
    'Pendekatan ini membantu tim menjaga kecepatan sekaligus kualitas, sehingga hasil akhirnya lebih sustainable untuk jangka panjang.',
  ].join(' ');

  const implementationChecklist = [
    'Definisikan target mingguan dengan satu metrik utama dan dua metrik pendukung.',
    'Tetapkan owner yang bertanggung jawab di setiap tahap eksekusi.',
    'Dokumentasikan keputusan yang berdampak pada kualitas, biaya, atau timeline.',
    'Review output dua kali seminggu dan catat bottleneck yang berulang.',
    'Tutup siklus mingguan dengan rencana perbaikan yang realistis untuk pekan berikutnya.',
  ];

  return [
    `<p>${intro}</p>`,
    `<h2>Konteks Utama</h2>`,
    `<p>${sectionA}</p>`,
    `<h2>Strategi Implementasi</h2>`,
    `<p>${sectionB}</p>`,
    `<p>${sectionC}</p>`,
    `<h2>Checklist Eksekusi</h2>`,
    `<ul>${implementationChecklist.map((item) => `<li>${item}</li>`).join('')}</ul>`,
    `<h2>Catatan Praktis dari Lapangan</h2>`,
    `<p>${sectionD}</p>`,
    `<h2>Kesimpulan</h2>`,
    `<p>${sectionE}</p>`,
    `<p>Artikel ini merupakan bagian ${index + 1} dari seri ${category.name} untuk kebutuhan development, testing pagination, dan simulasi filtering yang mendekati kondisi production.</p>`,
  ].join('\n');
}

function buildArticleDate(categoryIndex: number, articleIndex: number) {
  const now = Date.now();
  const hourOffset = (categoryIndex * 29 + articleIndex * 17) % 24;
  const dayOffset = 5 + categoryIndex * 14 + articleIndex * 3;

  const createdAt = new Date(now - (dayOffset * 24 + hourOffset) * 60 * 60 * 1000);
  const publishedAt = new Date(createdAt.getTime() + 90 * 60 * 1000);

  return { createdAt, publishedAt };
}

function createArticlesForCategory(
  category: CategoryBlueprint,
  categoryIndex: number,
  perCategory: number,
): SeedArticle[] {
  return Array.from({ length: perCategory }, (_, index) => {
    const topic = category.topics[index % category.topics.length];
    const title = TITLE_PATTERNS[index % TITLE_PATTERNS.length].replace('%TOPIC%', topic);
    const slug = slugify(`${category.slug}-${topic}-${index + 1}`);
    const intro = buildIntro(category, topic);
    const content = buildLongContent(category, topic, intro, index);
    const thumbnailSeed = `${category.slug}-${THUMBNAIL_VARIANTS[index % THUMBNAIL_VARIANTS.length]}-${index + 1}`;
    const thumbnailUrl = `https://picsum.photos/seed/${thumbnailSeed}/1280/720`;
    const { createdAt, publishedAt } = buildArticleDate(categoryIndex, index);

    const tags = [
      toTag(category.name),
      toTag(topic),
      toTag('insight praktis'),
      toTag('development testing'),
      toTag('konten editorial'),
    ].filter(Boolean);

    return {
      title,
      slug,
      content,
      thumbnailUrl,
      tags: [...new Set(tags)].slice(0, 12),
      categorySlug: category.slug,
      createdAt,
      publishedAt,
      views: 350 + categoryIndex * 270 + index * 89,
      isFeatured: categoryIndex === 0 && index === 0,
    };
  });
}

async function resetDatabase() {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename <> '_prisma_migrations'
  `;

  if (tables.length === 0) {
    return;
  }

  const qualifiedTables = tables
    .map((item) => `"public"."${item.tablename}"`)
    .join(', ');

  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${qualifiedTables} RESTART IDENTITY CASCADE;`);
}

async function seedUsers() {
  const passwordHashMap = new Map<string, string>();

  for (const user of USERS) {
    passwordHashMap.set(user.email, await bcrypt.hash(user.password, BCRYPT_ROUNDS));
  }

  for (const user of USERS) {
    const passwordHash = passwordHashMap.get(user.email);

    if (!passwordHash) {
      throw new Error(`Failed to create password hash for ${user.email}`);
    }

    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        username: user.username,
        password: passwordHash,
        role: user.role,
        isBanned: false,
        bannedAt: null,
        bannedReason: null,
        profile: {
          upsert: {
            create: {
              fullName: user.fullName,
              bio: user.bio,
              avatarUrl: user.avatarUrl ?? null,
            },
            update: {
              fullName: user.fullName,
              bio: user.bio,
              avatarUrl: user.avatarUrl ?? null,
            },
          },
        },
      },
      create: {
        email: user.email,
        username: user.username,
        password: passwordHash,
        role: user.role,
        profile: {
          create: {
            fullName: user.fullName,
            bio: user.bio,
            avatarUrl: user.avatarUrl ?? null,
          },
        },
      },
    });
  }
}

async function seedCategories() {
  for (const category of CATEGORY_BLUEPRINTS) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: {
        name: category.name,
        slug: category.slug,
        description: category.description,
      },
    });
  }
}

async function seedArticles() {
  const author = await prisma.user.findUnique({
    where: { email: 'authordemo@urgenz.com' },
    select: { id: true, role: true },
  });

  if (!author || author.role !== Role.AUTHOR) {
    throw new Error('Author account is missing or role is not AUTHOR');
  }

  const categoryMap = new Map(
    (
      await prisma.category.findMany({
        select: {
          id: true,
          slug: true,
        },
      })
    ).map((category) => [category.slug, category.id]),
  );

  const articles = CATEGORY_BLUEPRINTS.flatMap((category, categoryIndex) =>
    createArticlesForCategory(category, categoryIndex, 10),
  );

  await prisma.post.updateMany({
    data: {
      isFeatured: false,
    },
  });

  for (const article of articles) {
    const categoryId = categoryMap.get(article.categorySlug);

    if (!categoryId) {
      throw new Error(`Category not found for slug: ${article.categorySlug}`);
    }

    await prisma.post.upsert({
      where: { slug: article.slug },
      update: {
        title: article.title,
        content: article.content,
        thumbnailUrl: article.thumbnailUrl,
        views: article.views,
        status: 'PUBLISHED',
        publishedAt: article.publishedAt,
        authorId: author.id,
        isFeatured: article.isFeatured === true,
        postCategories: {
          deleteMany: {},
          create: [{ categoryId }],
        },
        postTags: {
          deleteMany: {},
          create: toTagRelationCreateInput(article.tags),
        },
      },
      create: {
        title: article.title,
        slug: article.slug,
        content: article.content,
        thumbnailUrl: article.thumbnailUrl,
        views: article.views,
        status: 'PUBLISHED',
        publishedAt: article.publishedAt,
        createdAt: article.createdAt,
        authorId: author.id,
        isFeatured: article.isFeatured === true,
        postCategories: {
          create: [{ categoryId }],
        },
        postTags: {
          create: toTagRelationCreateInput(article.tags),
        },
      },
    });
  }

  return articles;
}

async function seedComments() {
  const posts = await prisma.post.findMany();
  const users = await prisma.user.findMany();
  
  if (posts.length === 0 || users.length === 0) return;

  const targetPostCount = Math.floor(posts.length * Math.random() * 0.3 + posts.length * 0.15); // Randomly ~30%
  const shuffledPosts = [...posts].sort(() => 0.5 - Math.random());
  const selectedPosts = shuffledPosts.slice(0, Math.max(1, Math.floor(posts.length * 0.3)));

  for (const post of selectedPosts) {
    const numComments = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numComments; i++) {
        const user = users[Math.floor(Math.random() * users.length)];
        
        const comment = await prisma.comment.create({
            data: {
                content: `Ini adalah komentar otomatis ke-${i + 1} untuk artikel yang berjudul "${post.title}". Sangat informatif!`,
                postId: post.id,
                authorId: user.id,
                isApproved: true,
            }
        });

        if (Math.random() > 0.5) { // 50% chance to have a reply
            const replyUser = users[Math.floor(Math.random() * users.length)];
            await prisma.comment.create({
                data: {
                    content: `Saya setuju dengan pendapat Anda! (Balasan otomatis)`,
                    postId: post.id,
                    authorId: replyUser.id,
                    parentId: comment.id,
                    isApproved: true,
                }
            });
        }
    }
  }
}

async function main() {
  console.log('1) Resetting database data...');
  await resetDatabase();

  console.log('2) Seeding users and profiles...');
  await seedUsers();

  console.log('3) Seeding categories...');
  await seedCategories();

  console.log('4) Seeding articles...');
  const articles = await seedArticles();

  console.log('5) Seeding comments...');
  await seedComments();

  const summary = await prisma.$transaction([
    prisma.user.count(),
    prisma.category.count(),
    prisma.post.count(),
    prisma.comment.count(),
  ]);

  console.log('Seed completed successfully.');
  console.log(
    `Users: ${summary[0]}, Categories: ${summary[1]}, Posts: ${summary[2]}, Comments: ${summary[3]}, Generated Articles: ${articles.length}`,
  );
  console.log('Default login credentials:');
  console.log('- SUPERADMIN: superadmin@urgenz.com / [sesuai hash]');
  console.log('- AUTHOR: authordemo@urgenz.com / [sesuai hash]');
  console.log('- USER: userdemo@urgenz.com / [sesuai hash]');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
