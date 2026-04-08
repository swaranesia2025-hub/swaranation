'use client';


import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import AdsCard from '@/components/blog/AdsCard';
import ArticleAuthorCard from '@/components/blog/ArticleAuthorCard';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { ArticleContentViewer } from '@/components/post-editor/article-content-viewer';
import Container from '@/components/ui/Container';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import api, { adsApi, articleViewsApi, interactionApi } from '@/lib/api';
import { toTagSlug } from '@/lib/tag-utils';
import { useAuthStore } from '@/store/useAuthStore';
import type { ApiAd, ApiPopularTag, ApiPost } from '@/types/blog';




type CommentItem = {
  id: string;
  articleId: string;
  parentId: string | null;
  userId: string;
  content: string;
  isDeleted: boolean;
  createdAt: string;
  depth: number;
  replyCount: number;
  author: {
    id: string;
    username: string;
    role: string;
    profile: {
      avatarUrl: string | null;
    } | null;
  };
};

type PostDetail = {
  id: string;
  slug: string;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  views: number;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  category: {
    name: string;
    slug: string;
  };
  _count?: {
    comments?: number;
    likes?: number;
    bookmarks?: number;
  };
};

type CommentListResponse = {
  data: CommentItem[];
  meta: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
    totalTopLevel: number;
    totalComments: number;
  };
};

type ReplyListResponse = {
  data: CommentItem[];
  meta: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
    parentId: string;
    depth: number;
  };
};

const ShareIconFB = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" fill="#1877F2"/>
    <path d="M15 12H12.5V19H9.5V12H8V9.5H9.5V8C9.5 6.5 10 5.5 12 5.5H15V8H13.5C12.5 8 12.5 8.5 12.5 9.5V9.5H15L15 12Z" fill="white"/>
  </svg>
);

const ShareIconX = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" fill="black"/>
    <path d="M13.6 10.5L18.4 5H17.2L13.2 9.5L10 5H6.2L11 12.2L6 18H7.2L11.5 13.2L14.8 18H18.6L13.6 10.5ZM12 12.7L11.5 12L7.6 6.3H9.5L12.7 10.7L13.2 11.4L17.3 17.2H15.5L12 12.7Z" fill="white"/>
  </svg>
);

const ShareIconTelegram = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" fill="#0088CC"/>
    <path d="M16.5 8L6.5 12L9.5 13L10.5 16.5L12 14.5L14.5 16L16.5 8Z" fill="white"/>
  </svg>
);

const ShareIconWA = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="12" fill="#25D366"/>
    <path d="M12 6C9 6 6.5 8.4 6.5 11.4C6.5 12.6 6.9 13.6 7.5 14.5L6.5 17.5L9.6 16.5C10.3 17 11.1 17.2 12 17.2C15 17.2 17.5 14.7 17.5 11.7C17.5 8.7 15 6 12 6ZM14.9 14.1L12.5 12.8L12 13.1C11.5 13 11 12.4 10.5 11.5L11 10.9L10 8.6L8.8 9.3C8.7 9.8 9 11 10.2 12.5C11.1 13.8 12.5 14.5 13.2 14.6L14.9 14.1Z" fill="white"/>
  </svg>
);

const CopyIcon = () => (
   <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="9" y="9" width="9" height="9" rx="2" stroke="black" strokeWidth="1.5" />
      <path d="M7 15V7h8" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
   </svg>
);

const BookmarkIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 6C6 4.89543 6.89543 4 8 4H16C17.1046 4 18 4.89543 18 6V21L12 17L6 21V6Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const InstagramIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="16" height="16" rx="4" fill="white"/>
    <path d="M12 15C10.3 15 9 13.7 9 12C9 10.3 10.3 9 12 9C13.7 9 15 10.3 15 12C15 13.7 13.7 15 12 15ZM12 10.5C11.2 10.5 10.5 11.2 10.5 12C10.5 12.8 11.2 13.5 12 13.5C12.8 13.5 13.5 12.8 13.5 12C13.5 11.2 12.8 10.5 12 10.5ZM16.5 8.5C16.5 8.8 16.3 9 16 9C15.7 9 15.5 8.8 15.5 8.5C15.5 8.2 15.7 8 16 8C16.3 8 16.5 8.2 16.5 8.5Z" fill="#0644C0"/>
  </svg>
);

const TikTokIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" fill="white"/>
    <path d="M12.5 7V14.5C12.5 15.3 11.8 16 11 16C10.2 16 9.5 15.3 9.5 14.5C9.5 13.7 10.2 13 11 13V11.5C9.3 11.5 8 12.8 8 14.5C8 16.2 9.3 17.5 11 17.5C12.7 17.5 14 16.2 14 14.5V10.5C15 11.2 16 11.5 17 11.5V10C15.9 10 15 9.1 15 8L12.5 7Z" fill="#0644C0"/>
  </svg>
);

export default function PostDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { isAuthenticated, openAuthModal } = useAuthStore();
  const trackedPostIdRef = useRef<string | null>(null);

  const [post, setPost] = useState<PostDetail | null>(null);
  const [trending, setTrending] = useState<ApiPost[]>([]);
  const [popularTags, setPopularTags] = useState<ApiPopularTag[]>([]);
  const [postDetailAd, setPostDetailAd] = useState<ApiAd | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [totalComments, setTotalComments] = useState(0);
  const [nextCommentCursor, setNextCommentCursor] = useState<string | null>(null);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [repliesByParent, setRepliesByParent] = useState<Record<string, CommentItem[]>>({});
  const [replyNextCursorByParent, setReplyNextCursorByParent] = useState<Record<string, string | null>>({});
  const [loadingRepliesByParent, setLoadingRepliesByParent] = useState<Record<string, boolean>>({});
  const [replyTarget, setReplyTarget] = useState<{ id: string; depth: number } | null>(null);
  const [replyDraftByParent, setReplyDraftByParent] = useState<Record<string, string>>({});
  const [submittingReplyTo, setSubmittingReplyTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [interaction, setInteraction] = useState({
    likes: 0,
    bookmarks: 0,
    liked: false,
    bookmarked: false,
  });

  const resetReplyState = () => {
    setExpandedReplies({});
    setRepliesByParent({});
    setReplyNextCursorByParent({});
    setLoadingRepliesByParent({});
    setReplyTarget(null);
    setReplyDraftByParent({});
    setSubmittingReplyTo(null);
  };

  const loadTopComments = async (postId: string, cursor?: string, append = false) => {
    const response = await api.get<CommentListResponse>(`/posts/${postId}/comments`, {
      params: {
        limit: 10,
        cursor,
      },
    });

    const incoming = response.data.data ?? [];
    setComments((current) => (append ? [...current, ...incoming] : incoming));
    setTotalComments(response.data.meta?.totalComments ?? incoming.length);
    setNextCommentCursor(response.data.meta?.nextCursor ?? null);
  };

  const loadReplies = async (parentId: string, cursor?: string, append = false) => {
    setLoadingRepliesByParent((current) => ({ ...current, [parentId]: true }));
    try {
      const response = await api.get<ReplyListResponse>(`/comments/${parentId}/replies`, {
        params: {
          limit: 5,
          cursor,
        },
      });

      const incoming = response.data.data ?? [];
      setRepliesByParent((current) => ({
        ...current,
        [parentId]: append ? [...(current[parentId] ?? []), ...incoming] : incoming,
      }));
      setReplyNextCursorByParent((current) => ({
        ...current,
        [parentId]: response.data.meta?.nextCursor ?? null,
      }));
    } finally {
      setLoadingRepliesByParent((current) => ({ ...current, [parentId]: false }));
    }
  };

  const handleToggleReplies = async (comment: CommentItem) => {
    if (comment.replyCount <= 0) {
      return;
    }

    const currentlyOpen = Boolean(expandedReplies[comment.id]);
    if (currentlyOpen) {
      setExpandedReplies((current) => ({ ...current, [comment.id]: false }));
      return;
    }

    setExpandedReplies((current) => ({ ...current, [comment.id]: true }));
    if (!repliesByParent[comment.id]) {
      await loadReplies(comment.id);
    }
  };

  const refreshComments = async (postId: string) => {
    resetReplyState();
    await loadTopComments(postId);
  };

  useEffect(() => {
    // Scroll to top immediately when mounting the page
    window.scrollTo(0, 0);

    if (!slug) return;

    const load = async () => {
      setLoading(true);
      try {
        const postRes = await api.get<PostDetail>(`/posts/${slug}`);
        setPost(postRes.data);

        const shouldTrackView = trackedPostIdRef.current !== postRes.data.id;
        if (shouldTrackView) {
          trackedPostIdRef.current = postRes.data.id;
        }

        const [trendingRes, interactionRes, popularTagsRes, postDetailAdRes, trackedViewRes] = await Promise.all([
          api.get<ApiPost[]>('/posts/trending?limit=5').catch(() => ({ data: [] })),
          isAuthenticated
            ? interactionApi.getPostInteraction(postRes.data.id).catch(() => null)
            : Promise.resolve(null),
          api
            .get<ApiPopularTag[]>('/tags/popular', {
              params: { limit: 5 },
            })
            .catch(() => ({ data: [] as ApiPopularTag[] })),
          adsApi.getPublicByPlacement('post_detail').catch(() => ({ data: null as ApiAd | null })),
          shouldTrackView
            ? articleViewsApi.trackView(postRes.data.id).catch(() => null)
            : Promise.resolve(null),
        ]);

          await refreshComments(postRes.data.id).catch(() => {
            setComments([]);
            setTotalComments(0);
            setNextCommentCursor(null);
            resetReplyState();
          });
        setTrending(trendingRes.data ?? []);
        setPopularTags(popularTagsRes.data ?? []);
        setPostDetailAd(postDetailAdRes.data ?? null);

        if (interactionRes?.data) {
          setInteraction({
            likes: interactionRes.data.counts.likes,
            bookmarks: interactionRes.data.counts.bookmarks,
            liked: interactionRes.data.me.liked,
            bookmarked: interactionRes.data.me.bookmarked,
          });
        } else {
          setInteraction({
            likes: postRes.data._count?.likes ?? 0,
            bookmarks: postRes.data._count?.bookmarks ?? 0,
            liked: false,
            bookmarked: false,
          });
        }

        if (trackedViewRes?.data?.views !== undefined) {
          setPost((current) =>
            current
              ? {
                  ...current,
                  views: trackedViewRes.data.views,
                }
              : current,
          );
        }
      } catch {
        setPost(null);
        setComments([]);
        setTotalComments(0);
        setNextCommentCursor(null);
        resetReplyState();
        setPostDetailAd(null);
        setPopularTags([]);
        setInteraction({
          likes: 0,
          bookmarks: 0,
          liked: false,
          bookmarked: false,
        });
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [isAuthenticated, slug]);

  const handleSubmitComment = async () => {
    if (!post || !commentText.trim()) return;

    setSubmittingComment(true);
    try {
      await api.post(`/posts/${post.id}/comments`, {
        content: commentText.trim(),
      });
      setCommentText('');
      await refreshComments(post.id);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSubmitReply = async (parentComment: CommentItem) => {
    if (!post) return;

    const draft = (replyDraftByParent[parentComment.id] ?? '').trim();
    if (!draft) return;

    setSubmittingReplyTo(parentComment.id);
    try {
      await api.post(`/posts/${post.id}/comments`, {
        content: draft,
        parentId: parentComment.id,
      });

      setReplyDraftByParent((current) => ({
        ...current,
        [parentComment.id]: '',
      }));
      setReplyTarget(null);

      if (parentComment.depth === 0) {
        await refreshComments(post.id);
        setExpandedReplies((current) => ({ ...current, [parentComment.id]: true }));
        await loadReplies(parentComment.id);
        return;
      }

      setExpandedReplies((current) => ({ ...current, [parentComment.id]: true }));
      await loadReplies(parentComment.id);
    } finally {
      setSubmittingReplyTo(null);
    }
  };

  const handleLoadMoreComments = async () => {
    if (!post || !nextCommentCursor) return;

    setLoadingMoreComments(true);
    try {
      await loadTopComments(post.id, nextCommentCursor, true);
    } finally {
      setLoadingMoreComments(false);
    }
  };

  const handleLoadMoreReplies = async (parentId: string) => {
    const cursor = replyNextCursorByParent[parentId];
    if (!cursor) return;

    await loadReplies(parentId, cursor, true);
  };

  const handleToggleLike = async () => {
    if (!post) return;

    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }

    setLiking(true);
    try {
      const response = interaction.liked
        ? await interactionApi.unlikePost(post.id)
        : await interactionApi.likePost(post.id);

      setInteraction({
        likes: response.data.counts.likes,
        bookmarks: response.data.counts.bookmarks,
        liked: response.data.me.liked,
        bookmarked: response.data.me.bookmarked,
      });
    } finally {
      setLiking(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!post) return;

    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }

    setBookmarking(true);
    try {
      const response = interaction.bookmarked
        ? await interactionApi.unbookmarkPost(post.id)
        : await interactionApi.bookmarkPost(post.id);

      setInteraction({
        likes: response.data.counts.likes,
        bookmarks: response.data.counts.bookmarks,
        liked: response.data.me.liked,
        bookmarked: response.data.me.bookmarked,
      });
    } finally {
      setBookmarking(false);
    }
  };

  const authorDisplayName = post?.author.fullName?.trim() || 'Penulis';

  const renderCommentCard = (comment: CommentItem) => {
    const isReplyFormVisible = replyTarget?.id === comment.id;
    const canReply = comment.depth < 2;
    const hasReplies = comment.replyCount > 0;
    const isExpanded = Boolean(expandedReplies[comment.id]);
    const replies = repliesByParent[comment.id] ?? [];
    const isLoadingReplies = Boolean(loadingRepliesByParent[comment.id]);
    const nextReplyCursor = replyNextCursorByParent[comment.id];

    return (
      <div
        key={comment.id}
        className={`rounded-xl border border-slate-100 bg-slate-50/50 p-5 ${comment.depth > 0 ? 'ml-8' : ''}`}
      >
        <div className="flex items-start gap-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 11C14.2091 11 16 9.20914 16 7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7C8 9.20914 9.79086 11 12 11Z" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">{comment.author.username}</p>
            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                {new Date(comment.createdAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>

              {canReply ? (
                <button
                  type="button"
                  onClick={() => setReplyTarget((current) => (current?.id === comment.id ? null : { id: comment.id, depth: comment.depth }))}
                  className="text-[#0644C0] font-semibold hover:underline"
                >
                  Balas
                </button>
              ) : null}

              {hasReplies ? (
                <button
                  type="button"
                  onClick={() => void handleToggleReplies(comment)}
                  className="text-slate-600 font-semibold hover:underline"
                >
                  {isExpanded ? 'Sembunyikan balasan' : `Lihat balasan (${comment.replyCount})`}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <p className={`text-sm whitespace-pre-wrap ml-11 ${comment.isDeleted ? 'italic text-slate-400' : 'text-slate-700'}`}>
          {comment.content}
        </p>

        {isReplyFormVisible && (
          <div className="ml-11 mt-3 space-y-2">
            <textarea
              value={replyDraftByParent[comment.id] ?? ''}
              onChange={(event) =>
                setReplyDraftByParent((current) => ({
                  ...current,
                  [comment.id]: event.target.value,
                }))
              }
              placeholder="Tulis balasan..."
              className="w-full h-24 rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0644C0]/20 focus:border-[#0644C0] resize-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSubmitReply(comment)}
                disabled={submittingReplyTo === comment.id || (replyDraftByParent[comment.id] ?? '').trim().length < 3}
                className="rounded-lg bg-[#0644C0] px-4 py-2 text-xs font-bold text-white hover:bg-[#08399f] disabled:opacity-50 transition-colors"
              >
                {submittingReplyTo === comment.id ? 'Mengirim...' : 'Kirim balasan'}
              </button>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {isExpanded && (
          <div className="mt-4 space-y-3">
            {isLoadingReplies && replies.length === 0 ? (
              <p className="ml-11 text-xs text-slate-500">Memuat balasan...</p>
            ) : null}

            {replies.map((reply) => renderCommentCard(reply))}

            {nextReplyCursor ? (
              <div className="ml-11">
                <button
                  type="button"
                  onClick={() => void handleLoadMoreReplies(comment.id)}
                  disabled={Boolean(loadingRepliesByParent[comment.id])}
                  className="text-xs font-semibold text-[#0644C0] hover:underline disabled:opacity-50"
                >
                  {loadingRepliesByParent[comment.id] ? 'Memuat...' : 'Lihat balasan lainnya'}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <Navbar />

      <main className="py-8">
        <Container>
          {loading ? (
            <div className="mt-6 space-y-4 animate-pulse max-w-4xl">
              <div className="h-8 bg-slate-200 rounded w-1/4" />
              <div className="h-14 bg-slate-200 rounded w-3/4" />
              <div className="h-96 bg-slate-200 rounded" />
              <div className="h-4 bg-slate-200 rounded w-1/3" />
            </div>
          ) : !post ? (
            <div className="mt-10 p-12 rounded-2xl border border-dashed border-slate-300 text-center text-slate-500">
              Artikel tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-12">
              <article className="min-w-0">
                <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
                  <Link href="/" className="hover:text-[#0644C0] transition-colors">Beranda</Link>
                  <span>&gt;</span>
                  <Link href="/articles" className="hover:text-[#0644C0] transition-colors">Artikel</Link>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <span className="bg-[#0644C0] text-white px-3 py-1 text-sm font-semibold rounded-md">
                    {post.category?.name ?? 'Berlangsung'}
                  </span>
                  <span className="text-[#0644C0] font-semibold text-sm">
                    Diterbitkan pada {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </span>
                </div>

                <h1 className="text-4xl lg:text-[2.8rem] font-bold text-slate-900 leading-tight mb-4">
                  {post.title}
                </h1>

                <p className="text-sm text-slate-600 mb-4">
                  Penulis <span className="font-semibold text-slate-900">{authorDisplayName}</span>
                </p>

                <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <button aria-label="Share on Facebook" className="hover:opacity-80 transition-opacity"><ShareIconFB /></button>
                    <button aria-label="Share on X" className="hover:opacity-80 transition-opacity"><ShareIconX /></button>
                    <button aria-label="Share on Telegram" className="hover:opacity-80 transition-opacity"><ShareIconTelegram /></button>
                    <button aria-label="Share on WhatsApp" className="hover:opacity-80 transition-opacity"><ShareIconWA /></button>
                    <button aria-label="Copy link" className="hover:opacity-80 transition-opacity"><CopyIcon /></button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      aria-label="Like post"
                      onClick={() => void handleToggleLike()}
                      disabled={liking}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        interaction.liked
                          ? 'border-rose-200 bg-rose-50 text-rose-600'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill={interaction.liked ? "currentColor" : "none"} xmlns="http://www.w3.org/2000/svg">
                        <path d="M4.31802 6.31802C2.56066 8.07538 2.56066 10.9246 4.31802 12.682L12.0001 20.364L19.682 12.682C21.4393 10.9246 21.4393 8.07538 19.682 6.31802C17.9246 4.56066 15.0754 4.56066 13.318 6.31802L12.0001 7.63604L10.682 6.31802C8.92462 4.56066 6.07538 4.56066 4.31802 6.31802Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{interaction.likes}</span>
                    </button>
                    <button
                      aria-label="Bookmark post"
                      onClick={() => void handleToggleBookmark()}
                      disabled={bookmarking}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        interaction.bookmarked
                          ? 'border-[#0644C0]/25 bg-blue-50 text-[#0644C0]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <BookmarkIcon />
                      <span>{interaction.bookmarks}</span>
                    </button>
                  </div>
                </div>

                {post.thumbnailUrl && (
                  <div className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-2xl overflow-hidden mb-8">
                    <Image
                      src={post.thumbnailUrl}
                      alt={post.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 800px"
                      className="object-cover"
                    />
                  </div>
                )}

                <ArticleContentViewer content={post.content} className="mb-12 font-article-content" />

                <div className="bg-[#0644C0] text-white rounded-2xl p-8 md:p-10 text-center mb-12 shadow-lg">
                  <h3 className="text-2xl font-bold mb-2">Suka dengan konten ini?</h3>
                  <p className="text-blue-100 text-[1.05rem]">Dapatkan update konten informasi dan berita seputar gen Z setiap hari di media sosial kami!</p>
                  <div className="flex items-center justify-center gap-4 mt-6">
                    <a href="#" aria-label="Instagram urgenz"><InstagramIcon /></a>
                    <a href="#" aria-label="TikTok urgenz"><TikTokIcon /></a>
                  </div>
                </div>

                <section className="mb-12">
                  <h2 className="text-xl font-bold text-slate-900 mb-6">Komentar ({totalComments})</h2>

                  {comments.length > 0 && (
                    <div className="space-y-4 mb-8">
                      {comments.map((comment) => renderCommentCard(comment))}

                      {nextCommentCursor ? (
                        <button
                          type="button"
                          onClick={() => void handleLoadMoreComments()}
                          disabled={loadingMoreComments}
                          className="text-sm font-semibold text-[#0644C0] hover:underline disabled:opacity-50"
                        >
                          {loadingMoreComments ? 'Memuat...' : 'Lihat komentar lainnya'}
                        </button>
                      ) : null}
                    </div>
                  )}

                  <h3 className="text-base font-bold text-slate-900 mb-4">Tambah komentarmu</h3>
                  {isAuthenticated ? (
                    <div className="space-y-4">
                      <input 
                        type="text" 
                        placeholder="Nama" 
                        className="w-full rounded-lg bg-white border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0644C0]/20 focus:border-[#0644C0]" 
                        disabled 
                        value="Anda sudah login" 
                      />
                      <textarea
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Komentar"
                        className="w-full h-32 rounded-lg bg-white border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0644C0]/20 focus:border-[#0644C0] resize-none"
                      />
                      <button
                        onClick={() => void handleSubmitComment()}
                        disabled={submittingComment || commentText.trim().length < 3}
                        className="rounded-lg bg-[#0644C0] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#08399f] disabled:opacity-50 transition-colors"
                      >
                        {submittingComment ? 'Mengirim...' : 'Kirim'}
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                      <p className="text-sm text-slate-600 mb-4">Silakan login terlebih dahulu untuk menulis komentar.</p>
                      <button onClick={() => openAuthModal('login')} className="inline-block rounded-lg bg-[#0644C0] px-6 py-2 text-sm font-bold text-white hover:bg-[#08399f] transition-colors">
                        Login
                      </button>
                    </div>
                  )}
                </section>

                <div className="space-y-4">
                  <ArticleAuthorCard
                    authorId={post.author.id}
                    fullName={authorDisplayName}
                    avatarUrl={post.author.avatarUrl}
                  />

                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-base font-bold text-slate-900 mb-3">Label</p>
                    <div className="flex flex-wrap gap-2">
                      {post.tags.map((tag) => {
                        const slugValue = toTagSlug(tag);

                        if (!slugValue) {
                          return null;
                        }

                        return (
                          <Link
                            key={tag}
                            href={`/tags/${slugValue}`}
                            className="rounded-full bg-blue-50 px-4 py-1.5 text-xs font-semibold text-[#0644C0] transition-colors hover:bg-blue-100"
                          >
                            {tag}
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5 flex items-center justify-between">
                    <p className="text-base font-bold text-slate-900">Bagikan artikel ini</p>
                    <div className="flex items-center gap-2">
                      <button aria-label="Share on Facebook" className="hover:opacity-80 transition-opacity"><ShareIconFB /></button>
                      <button aria-label="Share on X" className="hover:opacity-80 transition-opacity"><ShareIconX /></button>
                      <button aria-label="Share on Telegram" className="hover:opacity-80 transition-opacity"><ShareIconTelegram /></button>
                      <button aria-label="Share on WhatsApp" className="hover:opacity-80 transition-opacity"><ShareIconWA /></button>
                      <button aria-label="Copy link" className="hover:opacity-80 transition-opacity"><CopyIcon /></button>
                    </div>
                  </div>
                </div>
              </article>

              <aside className="hidden lg:block space-y-8 mt-[104px]">
                <div className="space-y-8">
                  <div>
                    <h3 className="text-base font-bold text-[#0644C0] uppercase tracking-wider mb-4 border-l-4 border-[#0644C0] pl-3">
                      TERPOPULER
                    </h3>
                    
                    <ol className="space-y-5">
                      {trending.slice(0, 5).map((tPost, index) => (
                        <li key={tPost.id} className="flex gap-4">
                          <span className="text-2xl font-bold text-[#0644C0] leading-none shrink-0">
                            {index + 1}
                          </span>
                          <Link href={`/posts/${tPost.slug}`} className="text-sm font-semibold text-slate-700 leading-snug hover:text-[#0644C0] transition-colors">
                            {tPost.title}
                          </Link>
                        </li>
                      ))}
                      {trending.length === 0 && (
                        <p className="text-sm text-slate-500 italic">Belum ada konten terpopuler.</p>
                      )}
                    </ol>
                  </div>

                  {postDetailAd ? (
                    <div>
                      <h3 className="text-base font-bold text-[#0644C0] uppercase tracking-wider mb-4 border-l-4 border-[#0644C0] pl-3">
                        SPONSORED
                      </h3>
                      <AdsCard
                        title={postDetailAd.title}
                        description={postDetailAd.description ?? undefined}
                        href={postDetailAd.redirectUrl}
                        ctaLabel="Kunjungi"
                        image={postDetailAd.image}
                        openInNewTab
                      />
                    </div>
                  ) : null}

                  <div>
                    <h3 className="text-base font-bold text-[#0644C0] uppercase tracking-wider mb-4 border-l-4 border-[#0644C0] pl-3">
                      TAG POPULER
                    </h3>

                    {popularTags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {popularTags.map((tag) => (
                          <Link
                            key={tag.id}
                            href={`/tags/${tag.slug}`}
                            className="rounded-full border border-[#0644C0]/20 bg-[#f3f7ff] px-3 py-1.5 text-xs font-semibold text-[#0644C0] transition-colors hover:bg-[#e8f0ff]"
                          >
                            #{tag.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic">Belum ada tag populer.</p>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          )}
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
