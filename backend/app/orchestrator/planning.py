"""Turning an understanding into the turn's tasks, and running order (FR-03-02/03).

Tasks without dependencies run in parallel. A task that depends on others runs after
them, and only if they all completed ("if you have a room, book it"); otherwise it is
skipped and the reply explains what happened instead.
"""

from collections.abc import Mapping, Sequence

from app.agents.booking.agent import BookingSubtask
from app.agents.contracts import AgentResult, AgentStatus
from app.orchestrator.memory import SessionMemory, merge_booking
from app.orchestrator.understanding import Parsed, Task

MAX_KNOWLEDGE_TASKS = 3
NOTE_DECLINED = "declined_confirmation"


def plan(
    parsed: Parsed, memory: SessionMemory, *, agreed: bool = False
) -> tuple[list[Task], list[str]]:
    """The tasks to run this turn, and notes for the reply. Updates `memory`'s draft.

    `agreed`: the customer's own words are a plain yes (`is_plain_yes`), whatever the model
    made of them.
    """
    notes: list[str] = []
    knowledge = [t for t in parsed.tasks if t.agent == "knowledge"][:MAX_KNOWLEDGE_TASKS]
    bookings = [t for t in parsed.tasks if t.agent == "booking"]
    tasks: list[Task] = list(knowledge)

    draft = memory.draft()
    awaiting = memory.awaiting_confirmation and draft is not None
    confirmation = parsed.understanding.confirmation
    said_yes = confirmation == "yes" or (agreed and confirmation != "no")

    merged = draft
    for update in bookings:
        # Several booking subtasks in one turn describe one booking; fold them together.
        if update.booking is not None:
            merged = merge_booking(merged, update.booking)

    if awaiting and draft is not None and said_yes and _same_booking(merged, draft):
        # FR-04-03: the only way to commit. The previous reply read exactly this back and
        # the customer said yes. Repeating a detail ("is that at ten?") is not a yes, so a
        # booking subtask without one is read back again below.
        tasks.append(
            Task("confirm", "booking", booking=draft.model_copy(update={"confirmed": True}))
        )
    elif bookings and merged is not None:
        depends = tuple(dict.fromkeys(d for t in bookings for d in t.depends_on))
        memory.booking = merged.model_dump(mode="json", exclude={"confirmed"})
        tasks.append(Task(bookings[-1].id, "booking", booking=merged, depends_on=depends))
    elif awaiting and confirmation == "no":
        notes.append(NOTE_DECLINED)
    elif awaiting and draft is not None:
        # Something else was asked while the read-back waited for its yes: answer it, and
        # read the booking back again so that a later "yes" still means this booking.
        tasks.append(Task("pending", "booking", booking=draft))

    memory.awaiting_confirmation = False
    known = {task.id for task in tasks}
    return [_known_dependencies(task, known) for task in tasks], notes


def _same_booking(merged: BookingSubtask | None, draft: BookingSubtask) -> bool:
    """Whether this turn's booking details add nothing to what was read back."""
    without = {"confirmed"}
    return merged is not None and merged.model_dump(exclude=without) == draft.model_dump(
        exclude=without
    )


def _known_dependencies(task: Task, known: set[str]) -> Task:
    depends = tuple(d for d in task.depends_on if d in known and d != task.id)
    if depends == task.depends_on:
        return task
    return Task(task.id, task.agent, task.knowledge, task.booking, depends)


def ready_tasks(
    tasks: Sequence[Task], results: Mapping[str, AgentResult], skipped: Sequence[str]
) -> list[Task]:
    """Tasks not yet run whose dependencies have all completed."""
    return [
        task
        for task in tasks
        if task.id not in results
        and task.id not in skipped
        and all(_completed(results.get(d)) for d in task.depends_on)
    ]


def blocked_tasks(
    tasks: Sequence[Task], results: Mapping[str, AgentResult], skipped: Sequence[str]
) -> list[str]:
    """Tasks that can no longer run: a dependency didn't complete, or they wait in a cycle."""
    pending = [t for t in tasks if t.id not in results and t.id not in skipped]
    failed = [
        t.id
        for t in pending
        if any(d in skipped or (d in results and not _completed(results[d])) for d in t.depends_on)
    ]
    if failed:
        return failed
    if pending and not ready_tasks(tasks, results, skipped):
        return [t.id for t in pending]  # nothing can make progress: a dependency cycle
    return []


def _completed(result: AgentResult | None) -> bool:
    return result is not None and result.status is AgentStatus.COMPLETED
