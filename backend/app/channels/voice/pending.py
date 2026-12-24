"""Replies still being prepared while the caller waits on the line (ADR-0016).

Twilio gives a webhook 15 seconds to answer (https://www.twilio.com/docs/api/errors/11205);
after that the caller hears an error. A turn can take longer than that when the model is
slow, so the work runs in a task here and the webhook waits for it only briefly. If it isn't
done, the caller hears a few words and Twilio is sent back to wait again (`/voice/waiting`).

The tasks live in this process's memory, which is enough because the API is a single
process (ADR-0012). After a restart a waiting call is simply asked to repeat itself.
"""

import asyncio
import time
from collections.abc import Coroutine
from typing import Any

from app.channels.voice.twiml import VoiceResponse
from app.core.logging import get_logger

log = get_logger(__name__)


class PendingReply:
    def __init__(self, task: asyncio.Task[VoiceResponse]) -> None:
        self.task = task
        self.started = time.perf_counter()
        self.prompts = 0  # how many times the caller was asked to wait

    @property
    def waited_seconds(self) -> float:
        return time.perf_counter() - self.started


class PendingReplies:
    """One reply per call, keyed by Twilio's call id."""

    def __init__(self) -> None:
        self._replies: dict[str, PendingReply] = {}
        # Abandoned replies still finish (a booking may be half saved), so keep them alive.
        self._running: set[asyncio.Task[VoiceResponse]] = set()

    def get(self, call_sid: str) -> PendingReply | None:
        return self._replies.get(call_sid)

    def start(self, call_sid: str, work: Coroutine[Any, Any, VoiceResponse]) -> PendingReply:
        task = asyncio.create_task(work)
        self._running.add(task)
        task.add_done_callback(self._finished)
        reply = PendingReply(task)
        self._replies[call_sid] = reply
        return reply

    def forget(self, call_sid: str) -> None:
        self._replies.pop(call_sid, None)

    def _finished(self, task: asyncio.Task[VoiceResponse]) -> None:
        self._running.discard(task)
        if not task.cancelled() and (error := task.exception()) is not None:
            # Logged here because nobody may be waiting any more (the caller hung up).
            log.error("voice_reply_failed", error=type(error).__name__, exc_info=error)

    async def aclose(self, grace_seconds: float = 5.0) -> None:
        """On shutdown, let replies in progress finish, then stop them."""
        if self._running:
            _, late = await asyncio.wait(set(self._running), timeout=grace_seconds)
            for task in late:
                task.cancel()
            if late:
                await asyncio.wait(late)
        self._replies.clear()
