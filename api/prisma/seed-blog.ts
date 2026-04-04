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

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const toTagRelationCreateInput = (tags: string[]) =>
  tags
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

type SeedPost = {
  title: string;
  excerpt: string;
  body: string;
  thumbnailUrl: string;
  tags: string[];
  authorUsername: string;
  categorySlugs: string[];
  views: number;
  isFeatured?: boolean;
  publishedAt: Date;
};

const postSeedData: SeedPost[] = [
  {
    title: 'How Gen-Z Builds Trust Through Honest, Fast, and Useful Writing',
    excerpt:
      'Konten yang berhasil bukan yang paling panjang, tapi yang paling jelas, jujur, dan cepat memberi value.',
    body: 'Pembaca sekarang menilai kualitas tulisan dalam hitungan detik. Struktur paragraf yang rapi, angle yang relevan, dan data yang bisa diverifikasi menjadi faktor penting. Saat brand menulis dengan tone manusiawi, trust terbentuk jauh lebih cepat.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1400&q=80',
    tags: ['writing', 'strategy', 'genz'],
    authorUsername: 'superadmin',
    categorySlugs: ['tech', 'culture'],
    views: 14230,
    isFeatured: true,
    publishedAt: new Date('2026-03-31T08:00:00.000Z'),
  },
  {
    title: 'Why Content-First Design Wins in 2026',
    excerpt: 'Website yang fokus ke keterbacaan mempertahankan session duration lebih lama.',
    body: 'Layout modern tidak harus rumit. Dengan hierarchy tipografi yang kuat dan whitespace yang cukup, pengguna bisa memahami informasi lebih cepat. Konten yang mudah dipindai selalu mengungguli desain yang ramai.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1400&q=80',
    tags: ['design', 'ux', 'content'],
    authorUsername: 'author',
    categorySlugs: ['tech', 'culture'],
    views: 9930,
    publishedAt: new Date('2026-03-30T06:15:00.000Z'),
  },
  {
    title: 'Lifestyle Minimalism for Busy Creators',
    excerpt: 'Rutinitas sederhana membantu kreator tetap konsisten tanpa burnout.',
    body: 'Minimalism bukan cuma soal estetika. Ini soal mengurangi friction dalam proses kerja harian. Dengan sistem kerja yang lebih ringan, kreator bisa fokus pada ide dan distribusi konten.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1489515217757-5fd1be406fef?auto=format&fit=crop&w=1400&q=80',
    tags: ['lifestyle', 'creator', 'habit'],
    authorUsername: 'author',
    categorySlugs: ['lifestyle'],
    views: 5170,
    publishedAt: new Date('2026-03-29T04:20:00.000Z'),
  },
  {
    title: 'MMA Storylines That Changed Online Culture',
    excerpt: 'Pertarungan besar sering memicu gelombang narasi yang meluas ke media sosial.',
    body: 'MMA berkembang jadi fenomena budaya, bukan sekadar olahraga. Storyline fighter, konferensi pers, dan momen kontroversial berpengaruh besar pada cara audiens mengonsumsi berita dan hiburan digital.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=1400&q=80',
    tags: ['mma', 'culture', 'media'],
    authorUsername: 'superadmin',
    categorySlugs: ['mma', 'news'],
    views: 11020,
    publishedAt: new Date('2026-03-28T10:00:00.000Z'),
  },
  {
    title: 'Newsroom Workflow: Publish Faster Without Lowering Quality',
    excerpt: 'Sistem editorial yang disiplin membuat tim kecil bisa bergerak seperti tim besar.',
    body: 'Kunci newsroom modern adalah workflow yang repeatable. Gunakan checklist verifikasi, pemisahan peran yang jelas, dan standar kualitas sebelum publish. Hasilnya: cepat, tetap akurat, dan minim revisi.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1400&q=80',
    tags: ['news', 'workflow', 'editorial'],
    authorUsername: 'superadmin',
    categorySlugs: ['news', 'tech'],
    views: 8750,
    publishedAt: new Date('2026-03-27T07:40:00.000Z'),
  },
  {
    title: 'Creator Economy: Monetizing Niche Audiences the Smart Way',
    excerpt: 'Audiens kecil tapi loyal sering memberi conversion rate yang lebih tinggi.',
    body: 'Monetisasi tidak selalu soal traffic masif. Produk digital, membership, dan komunitas tertutup bisa menjadi mesin pertumbuhan yang sehat jika value proposition benar-benar spesifik.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=1400&q=80',
    tags: ['business', 'creator', 'growth'],
    authorUsername: 'author',
    categorySlugs: ['business', 'lifestyle'],
    views: 7010,
    publishedAt: new Date('2026-03-26T09:00:00.000Z'),
  },
  {
    title: 'Designing Better Reading Flow for Mobile Users',
    excerpt: 'Mayoritas traffic datang dari mobile, tapi pengalaman baca sering diabaikan.',
    body: 'Reading flow di mobile butuh ritme visual yang jelas. Heading yang ringkas, paragraph tidak terlalu panjang, dan CTA yang tidak memutus konsentrasi adalah fondasi utama pengalaman baca modern.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1400&q=80',
    tags: ['design', 'mobile', 'ux'],
    authorUsername: 'superadmin',
    categorySlugs: ['tech', 'lifestyle'],
    views: 6230,
    publishedAt: new Date('2026-03-25T05:10:00.000Z'),
  },
  {
    title: 'The New SEO Is Reader Satisfaction, Not Keyword Density',
    excerpt: 'Search engine semakin pintar membaca kualitas pengalaman pengguna.',
    body: 'Artikel dengan struktur jelas, jawaban relevan, dan user signals yang baik cenderung bertahan di ranking atas. SEO modern adalah kombinasi quality writing dan technical hygiene yang rapi.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=80',
    tags: ['seo', 'content', 'search'],
    authorUsername: 'author',
    categorySlugs: ['tech', 'business'],
    views: 12080,
    publishedAt: new Date('2026-03-24T11:30:00.000Z'),
  },
  {
    title: 'How to Build a Distinctive Blog Voice in 30 Days',
    excerpt: 'Voice yang khas membuat pembaca ingat dan kembali membaca tulisan kamu.',
    body: 'Mulai dari format kalimat, sudut pandang, dan ritme storytelling yang konsisten. Dalam 30 hari, tim editorial bisa membentuk brand voice yang kuat selama punya guideline, feedback loop, dan disiplin review.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1400&q=80',
    tags: ['writing', 'brand', 'voice'],
    authorUsername: 'superadmin',
    categorySlugs: ['culture', 'business'],
    views: 11670,
    publishedAt: new Date('2026-03-23T08:35:00.000Z'),
  },
  {
    title: 'From Viral Thread to Evergreen Article: Content Repurposing',
    excerpt: 'Konten pendek bisa menjadi artikel panjang yang tahan lama jika diolah dengan strategi.',
    body: 'Repurpose dimulai dari insight yang sudah terbukti menarik audiens. Thread media sosial bisa dikembangkan jadi artikel evergreen dengan data tambahan, studi kasus, dan struktur narasi yang lebih lengkap.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80',
    tags: ['content', 'repurposing', 'social'],
    authorUsername: 'author',
    categorySlugs: ['tech', 'news'],
    views: 9340,
    publishedAt: new Date('2026-03-22T03:25:00.000Z'),
  },
];

async function main() {
  const superadminEmail = process.env.SEED_SUPERADMIN_EMAIL ?? 'admin@mail.com';
  const superadminUsername = process.env.SEED_SUPERADMIN_USERNAME ?? 'superadmin';
  const superadminPassword = process.env.SEED_SUPERADMIN_PASSWORD ?? 'Superadmin123!';

  const authorEmail = process.env.SEED_AUTHOR_EMAIL ?? 'author@mail.com';
  const authorUsername = process.env.SEED_AUTHOR_USERNAME ?? 'author';
  const authorPassword = process.env.SEED_AUTHOR_PASSWORD ?? 'Author12345!';

  const userEmail = process.env.SEED_USER_EMAIL ?? 'user@mail.com';
  const userUsername = process.env.SEED_USER_USERNAME ?? 'user';
  const userPassword = process.env.SEED_USER_PASSWORD ?? 'User12345!';

  const [superadminPasswordHash, authorPasswordHash, userPasswordHash] = await Promise.all([
    bcrypt.hash(superadminPassword, 10),
    bcrypt.hash(authorPassword, 10),
    bcrypt.hash(userPassword, 10),
  ]);

  await prisma.user.upsert({
    where: { email: superadminEmail },
    update: {
      username: superadminUsername,
      role: Role.SUPERADMIN,
      password: superadminPasswordHash,
      isBanned: false,
      bannedAt: null,
      bannedReason: null,
    },
    create: {
      email: superadminEmail,
      username: superadminUsername,
      password: superadminPasswordHash,
      role: Role.SUPERADMIN,
      profile: {
        create: {
          bio: 'Default superadmin account',
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: authorEmail },
    update: {
      username: authorUsername,
      role: Role.AUTHOR,
      password: authorPasswordHash,
      isBanned: false,
      bannedAt: null,
      bannedReason: null,
    },
    create: {
      email: authorEmail,
      username: authorUsername,
      password: authorPasswordHash,
      role: Role.AUTHOR,
      profile: {
        create: {
          bio: 'Staff author account',
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: userEmail },
    update: {
      username: userUsername,
      role: Role.USER,
      password: userPasswordHash,
      isBanned: false,
      bannedAt: null,
      bannedReason: null,
    },
    create: {
      email: userEmail,
      username: userUsername,
      password: userPasswordHash,
      role: Role.USER,
      profile: {
        create: {
          bio: 'Default reader account',
        },
      },
    },
  });

  const categories = [
    { name: 'Tech', slug: 'tech', description: 'Update teknologi, produk, dan tren digital.' },
    { name: 'Lifestyle', slug: 'lifestyle', description: 'Strategi hidup produktif untuk kreator dan profesional muda.' },
    { name: 'MMA', slug: 'mma', description: 'Fight analysis, storyline, dan culture dari dunia MMA.' },
    { name: 'News', slug: 'news', description: 'Ringkasan kabar penting dengan konteks yang jelas.' },
    { name: 'Business', slug: 'business', description: 'Creator economy, monetization, dan growth strategy.' },
    { name: 'Culture', slug: 'culture', description: 'Opini, budaya internet, dan ide yang memicu diskusi.' },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: category,
    });
  }

  const users = await prisma.user.findMany({
    where: {
      username: { in: [superadminUsername, authorUsername, userUsername] },
    },
    select: { id: true, username: true },
  });

  const userByUsername = new Map(users.map((user) => [user.username, user.id]));

  const categoryRecords = await prisma.category.findMany({
    where: {
      slug: { in: categories.map((category) => category.slug) },
    },
    select: { id: true, slug: true },
  });

  const categoryBySlug = new Map(
    categoryRecords.map((category) => [category.slug, category.id]),
  );

  await prisma.post.updateMany({
    data: { isFeatured: false },
  });

  for (const item of postSeedData) {
    const slug = slugify(item.title);
    const authorId = userByUsername.get(item.authorUsername);

    if (!authorId) {
      throw new Error(`Author not found for seed post: ${item.authorUsername}`);
    }

    const categoryIds = item.categorySlugs
      .map((slugValue) => categoryBySlug.get(slugValue))
      .filter((value): value is string => Boolean(value));

    if (categoryIds.length === 0) {
      throw new Error(`No categories found for seed post: ${item.title}`);
    }

    const content = `${item.excerpt}\n\n${item.body}`;

    await prisma.post.upsert({
      where: { slug },
      update: {
        title: item.title,
        content,
        thumbnailUrl: item.thumbnailUrl,
        status: 'PUBLISHED',
        publishedAt: item.publishedAt,
        authorId,
        views: item.views,
        isFeatured: item.isFeatured === true,
        postCategories: {
          deleteMany: {},
          create: categoryIds.map((categoryId) => ({ categoryId })),
        },
        postTags: {
          deleteMany: {},
          create: toTagRelationCreateInput(item.tags),
        },
      },
      create: {
        title: item.title,
        slug,
        content,
        thumbnailUrl: item.thumbnailUrl,
        status: 'PUBLISHED',
        publishedAt: item.publishedAt,
        authorId,
        views: item.views,
        isFeatured: item.isFeatured === true,
        postCategories: {
          create: categoryIds.map((categoryId) => ({ categoryId })),
        },
        postTags: {
          create: toTagRelationCreateInput(item.tags),
        },
      },
    });
  }

  console.log(
    `Seed complete: ${users.length} users, ${categories.length} categories, ${postSeedData.length} posts`,
  );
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
