import CategoryBadge from '@/components/blog/CategoryBadge';
import { ApiCategory } from '@/types/blog';

type CategoryListProps = {
  categories: ApiCategory[];
};

export default function CategoryList({ categories }: CategoryListProps) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {categories.map((category, index) => {
        const count = category.postCount ?? category._count?.posts ?? 0;
        return (
          <CategoryBadge
            key={category.id}
            label={`${category.name} (${count})`}
            href={`/articles?category=${category.slug}`}
            active={index === 0}
          />
        );
      })}
    </div>
  );
}
