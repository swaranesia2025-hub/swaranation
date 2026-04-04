'use client';

import Link from 'next/link';

export default function BerandaPage() {
	return (
		<div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-200 px-6">
			<div className="text-center">
				<h1 className="text-3xl font-black">Beranda Blog</h1>
				<p className="mt-2 text-neutral-500">Halaman ini dipindahkan ke home utama.</p>
				<Link href="/" className="inline-block mt-4 px-4 py-2 rounded-lg bg-[#22c1d6] text-neutral-950 font-bold">
					Buka Homepage
				</Link>
			</div>
		</div>
	);
}
