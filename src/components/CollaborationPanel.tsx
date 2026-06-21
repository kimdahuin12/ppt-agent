"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ConnectionMode = "websocket" | "mock";
type ConnectionStatus = "connecting" | "connected" | "offline";

interface CollaborationPanelProps {
  deckId: string;
  deckTitle: string;
}

interface CollaborationEvent {
  type: "join" | "leave" | "presence" | "deck-update";
  userId: string;
  deckId: string;
  deckTitle?: string;
  userCount?: number;
  timestamp: number;
}

export default function CollaborationPanel({ deckId, deckTitle }: CollaborationPanelProps) {
  const [userId] = useState(() => `user-${Math.random().toString(36).slice(2, 8)}`);
  const [mode, setMode] = useState<ConnectionMode>(
    process.env.NEXT_PUBLIC_COLLAB_WS_URL ? "websocket" : "mock"
  );
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [userCount, setUserCount] = useState(1);
  const [lastEvent, setLastEvent] = useState<string>("협업 세션 준비 중");
  const socketRef = useRef<WebSocket | null>(null);

  const channelName = useMemo(() => `ppt-agent-collab:${deckId}`, [deckId]);

  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_COLLAB_WS_URL;
    const joinEvent: CollaborationEvent = {
      type: "join",
      userId,
      deckId,
      deckTitle,
      timestamp: Date.now(),
    };

    if (wsUrl) {
      setMode("websocket");
      setStatus("connecting");
      const socket = new WebSocket(`${wsUrl}?deckId=${encodeURIComponent(deckId)}`);
      socketRef.current = socket;

      socket.addEventListener("open", () => {
        setStatus("connected");
        setLastEvent("WebSocket 협업 세션에 연결되었습니다.");
        socket.send(JSON.stringify(joinEvent));
      });

      socket.addEventListener("message", (event) => {
        try {
          const data = JSON.parse(event.data) as CollaborationEvent;
          if (typeof data.userCount === "number") setUserCount(data.userCount);
          setLastEvent(
            data.type === "deck-update"
              ? "다른 사용자의 덱 업데이트를 수신했습니다."
              : `${data.userId} 이벤트: ${data.type}`
          );
        } catch {
          setLastEvent("협업 이벤트를 수신했습니다.");
        }
      });

      socket.addEventListener("close", () => {
        setStatus("offline");
        setLastEvent("WebSocket 연결이 종료되었습니다.");
      });

      socket.addEventListener("error", () => {
        setStatus("offline");
        setLastEvent("WebSocket 연결 오류가 발생했습니다.");
      });

      return () => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              ...joinEvent,
              type: "leave",
              timestamp: Date.now(),
            } satisfies CollaborationEvent)
          );
        }
        socket.close();
        socketRef.current = null;
      };
    }

    setMode("mock");
    setStatus("connected");
    setLastEvent("Mock 협업 채널에 연결되었습니다. 같은 브라우저의 다른 탭과 동기화됩니다.");

    const channel = new BroadcastChannel(channelName);
    channel.postMessage(joinEvent);

    channel.addEventListener("message", (event: MessageEvent<CollaborationEvent>) => {
      const data = event.data;
      if (!data || data.userId === userId || data.deckId !== deckId) return;

      if (data.type === "join") {
        setUserCount((count) => Math.max(count + 1, 2));
        setLastEvent(`${data.userId} 님이 mock 세션에 참여했습니다.`);
      } else if (data.type === "leave") {
        setUserCount((count) => Math.max(count - 1, 1));
        setLastEvent(`${data.userId} 님이 mock 세션에서 나갔습니다.`);
      } else if (data.type === "deck-update") {
        setLastEvent("다른 탭에서 덱 업데이트 이벤트를 수신했습니다.");
      }
    });

    return () => {
      channel.postMessage({
        ...joinEvent,
        type: "leave",
        timestamp: Date.now(),
      } satisfies CollaborationEvent);
      channel.close();
    };
  }, [channelName, deckId, deckTitle, userId]);

  function announceDeckUpdate() {
    const event: CollaborationEvent = {
      type: "deck-update",
      userId,
      deckId,
      deckTitle,
      userCount,
      timestamp: Date.now(),
    };

    if (mode === "mock") {
      const channel = new BroadcastChannel(channelName);
      channel.postMessage(event);
      channel.close();
    } else if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(event));
    }

    setLastEvent("현재 덱 업데이트 이벤트를 전송했습니다.");
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-200">협업 세션</p>
          <p className="text-xs text-slate-500">
            {mode === "websocket" ? "WebSocket" : "Mock BroadcastChannel"}
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
            status === "connected"
              ? "bg-emerald-500/10 text-emerald-300"
              : status === "connecting"
                ? "bg-yellow-500/10 text-yellow-300"
                : "bg-red-500/10 text-red-300"
          }`}
        >
          {status === "connected" ? "연결됨" : status === "connecting" ? "연결 중" : "오프라인"}
        </span>
      </div>

      <div className="rounded-lg bg-slate-800/60 p-3">
        <div className="text-xs text-slate-500">참여자</div>
        <div className="mt-1 text-2xl font-black text-cyan-300">{userCount}</div>
        <div className="mt-1 text-[11px] text-slate-500">{userId}</div>
      </div>

      <p className="text-xs text-slate-400">{lastEvent}</p>

      <button
        type="button"
        onClick={announceDeckUpdate}
        disabled={status !== "connected"}
        className={`w-full rounded-lg px-3 py-2 text-sm font-semibold transition ${
          status === "connected"
            ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
            : "bg-slate-800/50 text-slate-600 cursor-not-allowed"
        }`}
      >
        덱 업데이트 이벤트 전송
      </button>
    </div>
  );
}

