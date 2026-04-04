import { redirect } from 'next/navigation';

export default function ArticleAliasPage({ params }: { params: { slug: string } }) {
  redirect(`/posts/${params.slug}`);
}
