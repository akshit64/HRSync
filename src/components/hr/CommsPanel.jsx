import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  Megaphone,
  MessageCircle,
  Send,
  Users,
} from 'lucide-react';
import { useHR } from '../../context/HRContext';
import { SHIFTS, SITES } from '../../data/seedData';
import { formatTime, getSiteById } from '../../utils/calculations';

export default function CommsPanel() {
  const {
    employees,
    announcements,
    createAnnouncement,
    chatThreads,
    sendChatMessage,
    ensureDirectThread,
  } = useHR();

  // Announcement composer state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState('All'); // 'All' | 'Site' | 'Shift'
  const [targetValue, setTargetValue] = useState('site-meerpur');
  const [urgent, setUrgent] = useState(false);

  // Chat state
  const [activeThreadId, setActiveThreadId] = useState(chatThreads[0]?.id || '');
  const [chatText, setChatText] = useState('');
  const [newChatGuardId, setNewChatGuardId] = useState('');

  const handleBroadcast = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    createAnnouncement({
      title: title.trim(),
      message: message.trim(),
      targetType,
      targetValue: targetType === 'All' ? 'All Staff' : targetValue,
      urgent,
    });
    setTitle('');
    setMessage('');
    setUrgent(false);
  };

  const getTargetAudienceCount = (ann) => {
    if (ann.targetType === 'All') return employees.length;
    if (ann.targetType === 'Site') {
      return employees.filter((e) => e.siteId === ann.targetValue).length;
    }
    if (ann.targetType === 'Shift') {
      return employees.filter((e) => e.shift === ann.targetValue).length;
    }
    return employees.length;
  };

  const activeThread = useMemo(
    () => chatThreads.find((t) => t.id === activeThreadId) || chatThreads[0],
    [chatThreads, activeThreadId]
  );

  const handleSendHRMessage = (e) => {
    e.preventDefault();
    if (!chatText.trim() || !activeThread) return;
    sendChatMessage(activeThread.id, 'HR', 'HR Desk (Kanpur HQ)', chatText);
    setChatText('');
  };

  const handleStartGuardDM = (empId) => {
    if (!empId) return;
    const threadId = ensureDirectThread(empId);
    setActiveThreadId(threadId);
    setNewChatGuardId('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Targeted Broadcasts &amp; Field Chat
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Send instructions filtered by All Staff, Site, or Shift with live read receipts, or message field teams directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LEFT: Targeted Announcements + Read Receipts */}
        <div className="space-y-4">
          <form
            onSubmit={handleBroadcast}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
          >
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-slate-700" />
              New Targeted Announcement
            </h2>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline (e.g. Gate Audit Tomorrow 09:00 AM)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />

            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Clear instruction for field guards..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={targetType}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetType(val);
                  if (val === 'Site') setTargetValue(SITES[0].id);
                  if (val === 'Shift') setTargetValue('Night');
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
              >
                <option value="All">Audience: All Staff ({employees.length})</option>
                <option value="Site">Audience: Specific Site</option>
                <option value="Shift">Audience: Specific Shift</option>
              </select>

              {targetType === 'Site' && (
                <select
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
                >
                  {SITES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}

              {targetType === 'Shift' && (
                <select
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
                >
                  {Object.values(SHIFTS).map((sh) => (
                    <option key={sh.id} value={sh.id}>
                      {sh.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={urgent}
                  onChange={(e) => setUrgent(e.target.checked)}
                  className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                Mark as Urgent Alert
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Broadcast Now
              </button>
            </div>
          </form>

          {/* Broadcast History & Read-Receipt Tracker */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              Sent Broadcasts &amp; Read Receipts
            </h3>
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {announcements.map((ann) => {
                const totalTarget = getTargetAudienceCount(ann);
                const readCount = ann.readBy.length;
                const pct =
                  totalTarget > 0
                    ? Math.min(100, Math.round((readCount / totalTarget) * 100))
                    : 0;
                const targetLabel =
                  ann.targetType === 'Site'
                    ? getSiteById(ann.targetValue).name
                    : ann.targetType === 'Shift'
                    ? `${ann.targetValue} Shift`
                    : 'All Staff';

                return (
                  <div
                    key={ann.id}
                    className="rounded-xl border border-slate-200 p-3 bg-slate-50/70"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900">{ann.title}</p>
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-bold shrink-0">
                        {targetLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{ann.message}</p>

                    <div className="mt-2.5 flex items-center justify-between gap-3">
                      <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 shrink-0">
                        <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {readCount}/{totalTarget} guards read
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: WhatsApp-style In-App Chat */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col h-[620px]">
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold">Direct &amp; Site Group Chat</h2>
            </div>

            <select
              value={newChatGuardId}
              onChange={(e) => handleStartGuardDM(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer max-w-[165px]"
            >
              <option value="">+ Message Guard...</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.code} • {e.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 flex-1 min-h-0">
            {/* Thread List */}
            <div className="sm:col-span-5 border-b sm:border-b-0 sm:border-r border-slate-200 overflow-y-auto max-h-44 sm:max-h-none divide-y divide-slate-100">
              {chatThreads.map((thread) => {
                const isActive = thread.id === activeThread?.id;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`w-full text-left p-3 transition-colors cursor-pointer ${
                      isActive ? 'bg-emerald-50 border-l-4 border-l-emerald-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {thread.title}
                      </p>
                      {thread.type === 'site' && (
                        <Users className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">{thread.subtitle}</p>
                    {lastMsg && (
                      <p className="text-[11px] text-slate-600 truncate mt-1">
                        {lastMsg.senderRole === 'HR' ? 'You: ' : ''}
                        {lastMsg.text}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Conversation */}
            <div className="sm:col-span-7 flex flex-col min-h-0">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <p className="text-xs font-extrabold text-slate-900">
                  {activeThread?.title}
                </p>
                <p className="text-[10px] text-slate-500">{activeThread?.subtitle}</p>
              </div>

              <div className="flex-1 bg-[#efeae2] p-3.5 overflow-y-auto space-y-2.5">
                {activeThread?.messages.length === 0 ? (
                  <div className="text-center text-xs text-slate-600 bg-white/80 rounded-xl p-3 my-8">
                    Start a direct conversation with this guard.
                  </div>
                ) : (
                  activeThread?.messages.map((msg) => {
                    const isHR = msg.senderRole === 'HR';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isHR ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 shadow-xs text-xs ${
                            isHR
                              ? 'bg-slate-900 text-white rounded-br-xs'
                              : 'bg-white text-slate-900 rounded-bl-xs'
                          }`}
                        >
                          {!isHR && (
                            <p className="text-[10px] font-bold text-emerald-700 mb-0.5">
                              {msg.senderName}
                            </p>
                          )}
                          <p className="leading-snug">{msg.text}</p>
                          <p
                            className={`text-[9px] mt-1 text-right ${
                              isHR ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {formatTime(msg.timestamp)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSendHRMessage}
                className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Reply as HR Desk..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
