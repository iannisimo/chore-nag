"""State models for the chore-nag core engine. No Home Assistant imports."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, time, timedelta
from enum import StrEnum
from typing import Literal

ChoreStatus = Literal["not_due", "due", "impossible"]

EVENT_CHORE_DUE = "chore_nag_chore_due"
EVENT_NAG_SENT = "chore_nag_nag_sent"
EVENT_CHORE_COMPLETED = "chore_nag_chore_completed"
EVENT_TITLE_AWARDED = "chore_nag_title_awarded"
EVENT_TIMER_STOPPED = "chore_nag_timer_stopped"


DEFAULT_LEEWAY = timedelta(days=1)


@dataclass
class Recurring:
    interval: timedelta


@dataclass
class Triggered:
    delay: timedelta
    parent_id: str | None = None


@dataclass
class Manual:
    """No schedule: never due on its own. Done whenever it happens (e.g. as a parent for others)."""


Schedule = Recurring | Triggered | Manual


@dataclass(frozen=True)
class NagWindow:
    """Allowed nag times. weekdays: 0=Mon, weekday of the window's start; end<start wraps midnight."""

    weekdays: frozenset[int]
    start: time
    end: time


@dataclass
class Impossible:
    by: str
    at: datetime
    reason: str | None
    resume_at: datetime | None
    after_parent: bool


@dataclass
class PendingNag:
    """A nag its recipient hasn't acted on yet. Not started (or done) by `deadline` = skipped."""

    sent_at: datetime
    deadline: datetime  # sent_at + leeway / 2, shown as "you have until ..."
    remind_at: datetime | None  # halfway to the deadline; None once the reminder went out


@dataclass
class NagState:
    next_nag_at: datetime | None = None
    last_recipient: str | None = None
    last_sent_at: datetime | None = None
    pending: dict[str, PendingNag] = field(default_factory=dict)
    nagged_since_due: set[str] = field(default_factory=set)


@dataclass
class Chore:
    id: str
    name: str
    points: int
    schedule: Schedule
    created_at: datetime
    area: str | None = None
    nag_window: NagWindow | None = None
    leeway: timedelta = DEFAULT_LEEWAY
    # None: the default rate from Settings; 0: not timed (just marked done); > 0: own rate.
    points_per_minute: float | None = None
    status: ChoreStatus = "not_due"
    due_at: datetime | None = None
    last_completed_at: datetime | None = None
    impossible: Impossible | None = None
    nag: NagState = field(default_factory=NagState)


@dataclass
class Participant:
    id: str
    name: str
    user_id: str | None
    notify_service: str
    quiet_hours: tuple[time, time] | None = None
    snoozed_until: datetime | None = None
    last_nagged_at: datetime | None = None


@dataclass
class FeedEntry:
    at: datetime
    kind: str
    actor: str | None
    chore_id: str | None
    chore_name: str | None
    data: dict


@dataclass
class SkipEntry:
    at: datetime
    participant: str
    chore_id: str
    chore_name: str


@dataclass
class HallOfFameEntry:
    month: str
    title: Literal["hardest_worker", "most_independent"]
    winners: list[str]
    score: float


@dataclass
class Scores:
    month: str
    points: dict[str, float]
    initiative: dict[str, float]


TIMER_RESEND = timedelta(minutes=3)


@dataclass
class Member:
    """Someone working on a timer: time points count from `joined_at` to the timer's end."""

    joined_at: datetime
    points: float = 0.0
    initiative: float = 0.0


@dataclass
class Timer:
    """A timed chore in progress (or done): a configured chore (`chore_id`) or an ad-hoc one.

    Others can join a running timer; ending it ends it for everyone. Kept after stopping
    (end time editable) until the month rolls over.
    """

    id: str
    participant: str  # who started it (or, after they left, the earliest remaining member)
    name: str
    started_at: datetime
    chore_id: str | None = None
    members: dict[str, Member] = field(default_factory=dict)
    ended_at: datetime | None = None
    photo_id: str | None = None
    # Fixed when stopped, so a later end-time correction uses the same terms.
    rate: float = 0.0  # points per minute
    bonus: float = 0.0  # split between members
    fraction: float = 1.0  # early-completion fraction of a recurring chore (scales the bonus only)
    next_notify_at: datetime | None = None  # running only: next silent re-send of the notification
    last_notified_at: datetime | None = None

    @property
    def running(self) -> bool:
        return self.ended_at is None

    @property
    def points(self) -> float:
        return round(sum(m.points for m in self.members.values()), 2)


@dataclass
class HouseState:
    chores: dict[str, Chore]
    participants: dict[str, Participant]
    scores: Scores
    feed: list[FeedEntry]
    skips: list[SkipEntry]
    hall_of_fame: list[HallOfFameEntry]
    timers: dict[str, Timer] = field(default_factory=dict)


@dataclass(frozen=True)
class Settings:
    nag_chance: float = 0.75  # chance of at least one nag within a chore's leeway
    min_gap: timedelta = timedelta(minutes=5)
    photo_bonus: float = 0.2
    initiative_reward: float = 1.0
    skip_penalty: float = 1.0
    snooze_penalty: float = 0.5
    snooze_duration: timedelta = timedelta(minutes=30)
    timer_points_per_minute: float = 0.5  # default rate for timed chores
    retention: timedelta = timedelta(days=365)


class ReturnAfter(StrEnum):
    DAY_1 = "1d"
    DAYS_3 = "3d"
    WEEK_1 = "1w"
    AFTER_PARENT = "after_parent"


@dataclass(frozen=True)
class Nag:
    chore_id: str
    participant_id: str
    reminder: bool = False


@dataclass(frozen=True)
class TimerNotice:
    timer_id: str
    participant_id: str
    resend: bool = False  # silent replacement of the running notification


@dataclass
class Effects:
    notify: list[Nag] = field(default_factory=list)
    clear: list[Nag] = field(default_factory=list)
    announce: list[str] = field(default_factory=list)
    events: list[tuple[str, dict]] = field(default_factory=list)
    timer_notify: list[TimerNotice] = field(default_factory=list)
    timer_clear: list[TimerNotice] = field(default_factory=list)

    def merge(self, other: Effects) -> Effects:
        """Extend self in place with other's effects; returns self."""
        self.notify.extend(other.notify)
        self.clear.extend(other.clear)
        self.announce.extend(other.announce)
        self.events.extend(other.events)
        self.timer_notify.extend(other.timer_notify)
        self.timer_clear.extend(other.timer_clear)
        return self


class ChoreNagError(Exception):
    """Base error for chore-nag rule violations."""


class UnknownChore(ChoreNagError):
    pass


class UnknownParticipant(ChoreNagError):
    pass


class NotDue(ChoreNagError):
    pass


class InvalidReturn(ChoreNagError):
    pass


class InvalidChore(ChoreNagError):
    pass


class TimerError(ChoreNagError):
    """Unknown timer, a second running timer, someone else's timer, or an invalid end time."""
