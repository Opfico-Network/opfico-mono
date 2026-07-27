import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  FORUM_CHANNELS,
  FORUM_MAKERS,
  generateLiveForumPost,
  onlineMakerCount,
  seedForumPosts,
  typingMaker,
  type ForumChannelId,
  type ForumMaker,
  type ForumPost,
  type ForumPostKind,
} from './makersForum';
import { liveJitter, useLivePulse } from './useLivePulse';

type ForumValue = {
  tick: number;
  now: number;
  channel: ForumChannelId;
  setChannel: (id: ForumChannelId) => void;
  posts: ForumPost[];
  feed: ForumPost[];
  makers: ForumMaker[];
  onlineCount: number;
  typing: ForumMaker | null;
  channels: typeof FORUM_CHANNELS;
  postMessage: (input: {
    body: string;
    kind?: ForumPostKind;
    channel?: ForumChannelId;
    tags?: string[];
  }) => string | null;
  react: (postId: string, key: 'fire' | 'useful' | 'agree') => void;
};

const ForumContext = createContext<ForumValue | null>(null);

const MAX_POSTS = 80;

export function MakersForumProvider({
  children,
  intervalMs = 4000,
  selfName = 'You',
}: {
  children: ReactNode;
  intervalMs?: number;
  selfName?: string;
}) {
  const { tick, now } = useLivePulse(intervalMs);
  const [channel, setChannel] = useState<ForumChannelId>('lounge');
  const [posts, setPosts] = useState<ForumPost[]>(() => seedForumPosts());

  useEffect(() => {
    // Inject a live post every other tick so the room feels occupied without flooding.
    if (tick === 0 || tick % 2 !== 0) return;
    setPosts((prev) => {
      const next = generateLiveForumPost(tick, Date.now());
      return [next, ...prev].slice(0, MAX_POSTS);
    });
  }, [tick]);

  useEffect(() => {
    // Rare ambient reaction drift — every ~6 beats, small chance.
    if (tick === 0 || tick % 6 !== 0) return;
    setPosts((prev) =>
      prev.map((p, i) => {
        if (i > 4) return p;
        const bump = liveJitter(Math.floor(tick / 6), i + 1) > 0.72;
        if (!bump) return p;
        const key = (['fire', 'useful', 'agree'] as const)[Math.abs(tick + i) % 3]!;
        return {
          ...p,
          reactions: { ...p.reactions, [key]: p.reactions[key] + 1 },
        };
      }),
    );
  }, [tick]);

  const makers = useMemo(() => {
    const beat = Math.floor(tick / 8);
    return FORUM_MAKERS.map((m) => ({
      ...m,
      // Mostly stable presence; only one maker occasionally flickers offline.
      online:
        m.id === 'mk-jun'
          ? beat % 5 !== 3
          : m.online,
    }));
  }, [tick]);

  const feed = useMemo(
    () => posts.filter((p) => p.channel === channel),
    [posts, channel],
  );

  const postMessage = useCallback(
    (input: {
      body: string;
      kind?: ForumPostKind;
      channel?: ForumChannelId;
      tags?: string[];
    }) => {
      const body = input.body.trim();
      if (!body) return null;
      const ch = input.channel ?? channel;
      const id = `fp-mine-${Date.now()}`;
      const post: ForumPost = {
        id,
        channel: ch,
        kind: input.kind ?? (ch === 'insights' ? 'insight' : 'chat'),
        authorId: 'mk-self',
        body,
        tags: input.tags?.length ? input.tags : ['desk'],
        createdAt: Date.now(),
        reactions: { fire: 0, useful: 0, agree: 0 },
        replies: 0,
        mine: true,
      };
      setPosts((prev) => [post, ...prev].slice(0, MAX_POSTS));
      if (ch !== channel) setChannel(ch);
      return id;
    },
    [channel],
  );

  const react = useCallback((postId: string, key: 'fire' | 'useful' | 'agree') => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, reactions: { ...p.reactions, [key]: p.reactions[key] + 1 } }
          : p,
      ),
    );
  }, []);

  const value = useMemo<ForumValue>(
    () => ({
      tick,
      now,
      channel,
      setChannel,
      posts,
      feed,
      makers,
      onlineCount: onlineMakerCount(tick),
      typing: typingMaker(tick),
      channels: FORUM_CHANNELS,
      postMessage,
      react,
    }),
    [tick, now, channel, posts, feed, makers, postMessage, react],
  );

  // Keep selfName available for future author attribution without unused-lint noise.
  void selfName;

  return <ForumContext.Provider value={value}>{children}</ForumContext.Provider>;
}

export function useMakersForum(): ForumValue {
  const ctx = useContext(ForumContext);
  if (!ctx) throw new Error('useMakersForum must be used within MakersForumProvider');
  return ctx;
}
