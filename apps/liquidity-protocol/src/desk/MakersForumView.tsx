import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Hash,
  Lightbulb,
  MessageCircle,
  Radio,
  Send,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { useDesk } from '../domain/DeskContext';
import { useMakersForum } from '../live/MakersForumContext';
import {
  formatForumTime,
  makerById,
  makerInitials,
  type ForumPost,
  type ForumPostKind,
} from '../live/makersForum';

const KIND_LABEL: Record<ForumPostKind, string> = {
  chat: 'Chat',
  insight: 'Insight',
  alert: 'Alert',
  question: 'Question',
};

const KIND_HINT: Record<ForumPostKind, string> = {
  chat: 'Message the floor…',
  insight: 'Share a playbook or thesis…',
  alert: 'Flag risk, air pockets, halts…',
  question: 'Ask the desk…',
};

function AuthorAvatar({
  authorId,
  mine,
  accountName,
  size = 'md',
}: {
  authorId: string;
  mine?: boolean;
  accountName: string;
  size?: 'sm' | 'md';
}) {
  const maker = mine
    ? { name: accountName, accent: 1 }
    : makerById(authorId);
  if (!maker) return null;
  return (
    <span
      className={`pp-forum__avatar is-a${maker.accent % 6} is-${size}`}
      aria-hidden="true"
    >
      {makerInitials(maker.name)}
    </span>
  );
}

function PostCard({
  post,
  now,
  accountName,
  fresh,
  onReact,
}: {
  post: ForumPost;
  now: number;
  accountName: string;
  fresh?: boolean;
  onReact: (id: string, key: 'fire' | 'useful' | 'agree') => void;
}) {
  const maker = post.mine
    ? { name: accountName, handle: 'you', desk: 'Your desk', rank: 'You' }
    : makerById(post.authorId);

  return (
    <article
      className={[
        'pp-forum__post',
        `is-${post.kind}`,
        post.pinned ? 'is-pinned' : '',
        post.mine ? 'is-mine' : '',
        fresh ? 'is-fresh' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <AuthorAvatar authorId={post.authorId} mine={post.mine} accountName={accountName} />
      <div className="pp-forum__post-body">
        <header className="pp-forum__post-head">
          <strong>{maker?.name ?? 'Maker'}</strong>
          <span>@{maker?.handle ?? 'maker'}</span>
          <span className="pp-forum__desk">{maker?.desk ?? 'Desk'}</span>
          <em data-numeric>{formatForumTime(post.createdAt, now)}</em>
        </header>
        {post.kind !== 'chat' || post.pinned || post.tags.length ? (
          <div className="pp-forum__post-meta">
            {post.kind !== 'chat' ? (
              <span className={`pp-forum__kind is-${post.kind}`}>{KIND_LABEL[post.kind]}</span>
            ) : null}
            {post.pinned ? <span className="pp-forum__pin">Pinned</span> : null}
            {post.tags.map((t) => (
              <span key={t} className="pp-forum__tag">
                #{t}
              </span>
            ))}
          </div>
        ) : null}
        <p>{post.body}</p>
        <footer className="pp-forum__reacts">
          <button type="button" onClick={() => onReact(post.id, 'fire')} title="Fire">
            <Flame size={14} strokeWidth={2} />
            <span data-numeric>{post.reactions.fire}</span>
          </button>
          <button type="button" onClick={() => onReact(post.id, 'useful')} title="Useful">
            <Lightbulb size={14} strokeWidth={2} />
            <span data-numeric>{post.reactions.useful}</span>
          </button>
          <button type="button" onClick={() => onReact(post.id, 'agree')} title="Agree">
            <ThumbsUp size={14} strokeWidth={2} />
            <span data-numeric>{post.reactions.agree}</span>
          </button>
          <span className="pp-forum__replies">
            <MessageCircle size={14} strokeWidth={2} />
            <em data-numeric>{post.replies}</em>
            <span>reply</span>
          </span>
        </footer>
      </div>
    </article>
  );
}

export function MakersForumView() {
  const { state } = useDesk();
  const {
    tick,
    now,
    channel,
    setChannel,
    feed,
    posts,
    makers,
    onlineCount,
    typing,
    channels,
    postMessage,
    react,
  } = useMakersForum();
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<ForumPostKind>('chat');
  const [freshId, setFreshId] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  const insights = useMemo(
    () => posts.filter((p) => p.kind === 'insight').slice(0, 6),
    [posts],
  );
  const onlineMakers = makers.filter((m) => m.online);
  const channelMeta = channels.find((c) => c.id === channel);
  // Chat order: oldest → newest (Discord-style)
  const chatFeed = useMemo(() => [...feed].reverse(), [feed]);

  const newest = feed[0];
  const highlightId = newest && Date.now() - newest.createdAt < 4000 ? newest.id : freshId;

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chatFeed.length, channel]);

  function submit() {
    const body = draft.trim();
    if (!body) return;
    const id = postMessage({ body, kind });
    setDraft('');
    if (id) setFreshId(id);
  }

  return (
    <div className="pp-view pp-forum" data-protocol-tour="dash-forum">
      <div className="pp-forum__shell">
        <nav className="pp-forum__channels" aria-label="Forum channels">
          <header className="pp-forum__channels-head">
            <strong>Floor</strong>
            <span>
              <i aria-hidden="true" />
              {onlineCount} online
            </span>
          </header>
          <p className="pp-forum__channels-label">Channels</p>
          {channels.map((c) => {
            const count = posts.filter((p) => p.channel === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                className={channel === c.id ? 'is-active' : undefined}
                onClick={() => setChannel(c.id)}
              >
                <Hash size={15} strokeWidth={2.25} aria-hidden="true" />
                <span className="pp-forum__channel-copy">
                  <strong>{c.label}</strong>
                  <em>{c.blurb}</em>
                </span>
                <b data-numeric>{count}</b>
              </button>
            );
          })}
        </nav>

        <section className="pp-forum__main" aria-label={`${channelMeta?.label ?? 'Lounge'} chat`}>
          <header className="pp-forum__main-head">
            <div className="pp-forum__main-title">
              <Hash size={18} strokeWidth={2.25} aria-hidden="true" />
              <div>
                <strong>{channelMeta?.label ?? 'Lounge'}</strong>
                <span>{channelMeta?.blurb ?? 'Open maker chatter'}</span>
              </div>
            </div>
            <div className="pp-forum__presence" aria-label="Makers online">
              {onlineMakers.slice(0, 7).map((m) => (
                <span
                  key={m.id}
                  className={`pp-forum__presence-chip is-a${m.accent % 6}`}
                  title={`${m.name} · ${m.desk}`}
                >
                  <i aria-hidden="true" />
                  {m.name.split(' ')[0]}
                </span>
              ))}
              {onlineMakers.length > 7 ? (
                <span className="pp-forum__presence-more">+{onlineMakers.length - 7}</span>
              ) : null}
            </div>
          </header>

          <div className="pp-forum__feed" ref={feedRef} aria-live="polite">
            {!chatFeed.length ? (
              <div className="pp-forum__empty">
                <MessagesEmpty />
                <strong>Welcome to #{channelMeta?.label?.toLowerCase() ?? 'lounge'}</strong>
                <p>This is the start of the channel — drop a note for makers on the plane.</p>
              </div>
            ) : (
              chatFeed.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  now={now}
                  accountName={state.provider.name}
                  fresh={post.id === highlightId}
                  onReact={react}
                />
              ))
            )}
          </div>

          <div className="pp-forum__dock">
            {typing ? (
              <div className="pp-forum__typing" key={`t-${tick}`}>
                <span className="pp-forum__typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <strong>{typing.name.split(' ')[0]}</strong> is typing…
              </div>
            ) : (
              <div className="pp-forum__typing is-idle">
                <Radio size={12} strokeWidth={2} aria-hidden="true" />
                Live on the sample plane
              </div>
            )}

            <form
              className="pp-forum__composer"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <div className="pp-forum__composer-kinds" role="group" aria-label="Post kind">
                {(['chat', 'insight', 'question', 'alert'] as ForumPostKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={kind === k ? 'is-active' : undefined}
                    data-kind={k}
                    onClick={() => setKind(k)}
                  >
                    {KIND_LABEL[k]}
                  </button>
                ))}
              </div>
              <div className="pp-forum__composer-row">
                <AuthorAvatar
                  authorId="you"
                  mine
                  accountName={state.provider.name}
                  size="sm"
                />
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  placeholder={KIND_HINT[kind]}
                  rows={2}
                  maxLength={480}
                />
                <button
                  type="submit"
                  className="pp-forum__send"
                  disabled={!draft.trim()}
                  aria-label="Send"
                >
                  <Send size={16} strokeWidth={2} />
                </button>
              </div>
              <p className="pp-forum__composer-hint">
                Enter to send · Shift+Enter for newline · {draft.length}/480
              </p>
            </form>
          </div>
        </section>

        <aside className="pp-forum__rail" aria-label="Members and insights">
          <section className="pp-forum__rail-block">
            <header className="pp-forum__rail-head">
              <strong>Online — {onlineCount}</strong>
            </header>
            <ul className="pp-forum__roster">
              {makers.map((m) => (
                <li key={m.id} className={m.online ? 'is-online' : 'is-away'}>
                  <span className="pp-forum__roster-avatar">
                    <span className={`pp-forum__avatar is-a${m.accent % 6} is-sm`} aria-hidden="true">
                      {makerInitials(m.name)}
                    </span>
                    <i aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{m.name}</strong>
                    <span>
                      {m.desk} · {m.rank}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="pp-forum__rail-block">
            <header className="pp-forum__rail-head">
              <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
              <strong>Live insights</strong>
            </header>
            <ul className="pp-forum__insight-list">
              {insights.map((p) => {
                const m = p.mine ? { name: state.provider.name } : makerById(p.authorId);
                return (
                  <li key={p.id} className={p.id === highlightId ? 'is-fresh' : undefined}>
                    <strong>{m?.name ?? 'Maker'}</strong>
                    <p>{p.body}</p>
                    <span>
                      {formatForumTime(p.createdAt, now)} · {p.reactions.useful} useful
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

function MessagesEmpty() {
  return (
    <span className="pp-forum__empty-mark" aria-hidden="true">
      <Hash size={22} strokeWidth={2} />
    </span>
  );
}
