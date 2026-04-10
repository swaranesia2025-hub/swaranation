const fs = require('fs');

const file = 'c:/INSIGNIA/URGENZ-SWARA-NEWS/urgenzswarablog/api/src/post/post.service.ts';
let code = fs.readFileSync(file, 'utf8');

const oldRegex = /private mapPostRecord[\s\S]*?private buildExcerpt/;

const newStr = `private mapPostRecord(post: PostWithRelations, isPublic = true) {
    const { postCategories, postTags, views, _count, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;
    const tags = postTags.map((entry) => entry.tag.name).sort((a, b) =>
      a.localeCompare(b),
    );
    const { profile, ...author } = rest.author;

    const base = {
      ...rest,
      tags,
      author: {
        ...author,
        fullName: profile?.fullName?.trim() || author.username,
        avatarUrl: profile?.avatarUrl ?? null,
      },
      categories,
      category,
      excerpt: this.buildExcerpt(post.content),
    };

    if (isPublic) {
      return base;
    }

    return {
      ...base,
      views,
      _count,
    };
  }

  private mapPostListRecord(post: PostListRecord, isPublic = true) {
    const { postCategories, postTags, content, views, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;
    const tags = postTags.map((entry) => entry.tag.name).sort((a, b) =>
      a.localeCompare(b),
    );
    const { profile, ...author } = rest.author;

    const base = {
      ...rest,
      tags,
      author: {
        ...author,
        fullName: profile?.fullName?.trim() || author.username,
        avatarUrl: profile?.avatarUrl ?? null,
      },
      categories,
      category,
      excerpt: this.buildExcerpt(content),
    };

    if (isPublic) {
      return base;
    }

    return {
      ...base,
      views,
      _count: (post as any)._count || null,
    };
  }

  private buildExcerpt`;

code = code.replace(oldRegex, newStr);

fs.writeFileSync(file, code, 'utf8');
console.log('Fixed mappings in post.service.ts!');
