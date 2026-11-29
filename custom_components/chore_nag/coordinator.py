"""ChoreNagCoordinator: owns the House, its Store and the wakeup timer."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import datetime, time, timedelta
import logging
import random
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_state_change_event
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    AVAILABLE,
    CONF_AVAILABILITY_OPTIONS,
    CONF_MIN_GAP,
    CONF_NAG_CHANCE,
    CONF_TIMER_POINTS,
    CONF_NOTIFY_SERVICE,
    CONF_PARTICIPANTS,
    CONF_PERSON,
    CONF_PHOTO_BONUS,
    CONF_QUIET_END,
    CONF_QUIET_START,
    CONF_SKIP_PENALTY,
    CONF_SNOOZE_MINUTES,
    CONF_SNOOZE_PENALTY,
    DEFAULT_OPTIONS,
    SIGNAL_CHANGED,
    STORAGE_KEY,
    STORAGE_VERSION,
)
from .core import (
    ChoreNagError,
    Effects,
    House,
    Participant,
    Settings,
    month_key,
    new_state,
    state_from_dict,
    state_to_dict,
)
from .debug import attach_debug
from .photos import async_cleanup_photos
from .notify_bridge import (
    EVENT_NOTIFICATION_ACTION,
    EVENT_NOTIFICATION_CLEARED,
    announce_payload,
    clear_payload,
    nag_payload,
    parse_action,
    parse_cleared_timer,
    timer_clear_payload,
    timer_payload,
)

_LOGGER = logging.getLogger(__name__)

SAVE_DELAY = 1

Op = Callable[[House, datetime], Any]


def noop(house: House, now: datetime) -> None:
    """An operation that only ticks."""
    return None


def settings_from_options(options: dict[str, Any]) -> Settings:
    o = {**DEFAULT_OPTIONS, **options}
    return Settings(
        nag_chance=o[CONF_NAG_CHANCE] / 100,
        min_gap=timedelta(minutes=o[CONF_MIN_GAP]),
        photo_bonus=float(o[CONF_PHOTO_BONUS]),
        skip_penalty=float(o[CONF_SKIP_PENALTY]),
        snooze_penalty=float(o[CONF_SNOOZE_PENALTY]),
        snooze_duration=timedelta(minutes=o[CONF_SNOOZE_MINUTES]),
        timer_points_per_minute=float(o[CONF_TIMER_POINTS]),
    )


class ChoreNagCoordinator:
    """Single entry point for every chore-nag operation."""

    house: House

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._lock = asyncio.Lock()
        self._listeners: list[Callable[[], None]] = []
        self._unsubs: list[CALLBACK_TYPE] = []
        self._timer: CALLBACK_TYPE | None = None
        self._availability: dict[str, str] = {}
        self._unloaded = False

    # --- options ------------------------------------------------------------------

    @property
    def options(self) -> dict[str, Any]:
        return {**DEFAULT_OPTIONS, **self.entry.options}

    def participant_ids(self) -> list[str]:
        return [p[CONF_PERSON] for p in self.options[CONF_PARTICIPANTS]]

    def _participants(self) -> list[Participant]:
        known = self.house.state.participants if hasattr(self, "house") else {}
        out: list[Participant] = []
        for conf in self.options[CONF_PARTICIPANTS]:
            pid = conf[CONF_PERSON]
            state = self.hass.states.get(pid)
            prev = known.get(pid)
            if state is not None:
                name = state.attributes.get("friendly_name") or pid.split(".", 1)[-1]
                user_id = state.attributes.get("user_id")
            else:
                # Person entity missing (deleted or not loaded yet): keep what we knew.
                name = prev.name if prev else pid.split(".", 1)[-1]
                user_id = prev.user_id if prev else None
            quiet = None
            if conf.get(CONF_QUIET_START) and conf.get(CONF_QUIET_END):
                quiet = (time.fromisoformat(conf[CONF_QUIET_START]), time.fromisoformat(conf[CONF_QUIET_END]))
            out.append(
                Participant(
                    id=pid, name=name, user_id=user_id, notify_service=conf[CONF_NOTIFY_SERVICE], quiet_hours=quiet
                )
            )
        return out

    @callback
    def apply_options(self) -> None:
        """Rebuild settings and participants from the entry options."""
        self.house.settings = settings_from_options(self.options)
        self.house.set_participants(self._participants())
        allowed = set(self.options[CONF_AVAILABILITY_OPTIONS])
        for pid, value in list(self._availability.items()):
            if value not in allowed:
                self._availability[pid] = AVAILABLE

    # --- lifecycle ------------------------------------------------------------------

    async def async_setup(self) -> None:
        tz = dt_util.get_default_time_zone()
        data = await self.store.async_load()
        now = dt_util.utcnow()
        state = state_from_dict(data) if data else new_state(month_key(now, tz))
        self.house = House(state, settings_from_options(self.options), tz, random.Random())
        self.house.set_participants(self._participants())
        attach_debug(self)
        if pids := self.participant_ids():
            self._unsubs.append(async_track_state_change_event(self.hass, pids, self._on_person_changed))
        self._unsubs.append(self.hass.bus.async_listen(EVENT_NOTIFICATION_ACTION, self._on_notification_action))
        self._unsubs.append(self.hass.bus.async_listen(EVENT_NOTIFICATION_CLEARED, self._on_notification_cleared))
        await self.async_run(noop)
        await self._async_cleanup_photos()

    async def _async_cleanup_photos(self) -> None:
        try:
            await async_cleanup_photos(self.hass, self.house.state.scores.month)
        except OSError as err:
            _LOGGER.warning("chore-nag photo cleanup failed: %s", err)

    async def async_unload(self) -> None:
        self._unloaded = True
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        if self._timer is not None:
            self._timer()
            self._timer = None
        await self.store.async_save(self._data())

    def _data(self) -> dict[str, Any]:
        return state_to_dict(self.house.state)

    # --- running operations ------------------------------------------------------------

    async def async_run(self, op: Op) -> Any:
        """Run a core op, tick, execute effects, save, reschedule and notify listeners."""
        async with self._lock:
            now = dt_util.utcnow()
            month = self.house.state.scores.month
            result = op(self.house, now)
            if isinstance(result, Effects):
                effects = result
            elif isinstance(result, tuple) and len(result) == 2 and isinstance(result[1], Effects):
                effects = result[1]  # (value, effects), e.g. start_timer
            else:
                effects = Effects()
            effects.merge(self.house.tick(now, self.present()))
            await self._async_execute(effects)
            if self.house.state.scores.month != month:
                await self._async_cleanup_photos()
            self.store.async_delay_save(self._data, SAVE_DELAY)
            self._reschedule(now)
        self._notify()
        return result

    async def _async_execute(self, effects: Effects) -> None:
        """Send notifications, clears and announcements; fire bus events. Failures are logged."""
        participants = self.house.state.participants
        chores = self.house.state.chores
        for nag in effects.clear:
            if (p := participants.get(nag.participant_id)) is not None:
                await self._async_notify(p.notify_service, clear_payload(nag.chore_id))
        now = dt_util.utcnow()
        for nag in effects.notify:
            p = participants.get(nag.participant_id)
            chore = chores.get(nag.chore_id)
            if p is None or chore is None:
                continue
            pending = chore.nag.pending.get(p.id)
            if nag.reminder and pending is None:
                continue  # answered in the meantime
            payload = nag_payload(
                chore.id,
                chore.name,
                p.id,
                pending.deadline if pending else None,
                now=now,
                timed=self.house.is_timed(chore),
                reminder=nag.reminder,
            )
            await self._async_notify(p.notify_service, payload)
        timers = self.house.state.timers
        for notice in effects.timer_clear:
            if (p := participants.get(notice.participant_id)) is not None:
                await self._async_notify(p.notify_service, timer_clear_payload(notice.timer_id))
        for notice in effects.timer_notify:
            p = participants.get(notice.participant_id)
            timer = timers.get(notice.timer_id)
            if p is not None and timer is not None and timer.running and p.id in timer.members:
                others = [participants[o].name for o in timer.members if o != p.id and o in participants]
                await self._async_notify(
                    p.notify_service,
                    timer_payload(timer.id, timer.name, timer.started_at, p.id, notice.resend, others),
                )
        for text in effects.announce:
            for p in participants.values():
                await self._async_notify(p.notify_service, announce_payload(text))
        for event_type, data in effects.events:
            self.hass.bus.async_fire(event_type, data)

    async def _async_notify(self, service: str, payload: dict[str, Any]) -> None:
        domain, _, name = service.partition(".")
        if not name:
            domain, name = "notify", service
        try:
            await self.hass.services.async_call(domain, name, payload, blocking=True)
        except HomeAssistantError as err:
            _LOGGER.warning("chore-nag could not call %s: %s", service, err)
        except Exception:
            _LOGGER.exception("chore-nag: unexpected error calling %s", service)

    @callback
    def _on_notification_action(self, event: Event) -> None:
        parsed = parse_action(event.data.get("action", ""))
        if parsed is None:
            return
        kind, chore_id, pid = parsed

        def op(house: House, now: datetime) -> Any:
            try:
                if kind == "done":
                    return house.complete(pid, chore_id, now)
                if kind == "start":
                    return house.start_chore(pid, chore_id, now)
                if kind == "timer_stop":
                    return house.stop_timer(pid, chore_id, now)
                return house.snooze(pid, now)
            except ChoreNagError as err:
                _LOGGER.debug("Ignoring stale chore-nag action %s: %s", event.data.get("action"), err)
                return None

        self.entry.async_create_background_task(self.hass, self.async_run(op), "chore_nag_action")

    @callback
    def _on_notification_cleared(self, event: Event) -> None:
        """Android reports dismissed notifications: a running timer's comes straight back."""
        timer_id = parse_cleared_timer(event.data.get("tag"))
        if timer_id is None or timer_id not in self.house.state.timers:
            return
        self.entry.async_create_background_task(
            self.hass, self.async_run(lambda house, now: house.resend_timer(timer_id, now)), "chore_nag_timer_cleared"
        )

    @callback
    def _reschedule(self, now: datetime) -> None:
        if self._timer is not None:
            self._timer()
            self._timer = None
        if self._unloaded:
            return
        when = max(self.house.next_wakeup(now), now + timedelta(seconds=1))
        self._timer = async_track_point_in_utc_time(self.hass, self._on_timer, when)

    @callback
    def _on_timer(self, _now: datetime) -> None:
        self._timer = None
        self._schedule_noop()

    @callback
    def _schedule_noop(self) -> None:
        if self._unloaded:
            return
        self.entry.async_create_background_task(self.hass, self.async_run(noop), "chore_nag_tick")

    @callback
    def _on_person_changed(self, event: Event[EventStateChangedData]) -> None:
        # Names/user ids may have changed; runtime fields are kept by set_participants.
        self.house.set_participants(self._participants())
        self._schedule_noop()

    # --- presence and availability -----------------------------------------------------

    def present(self) -> set[str]:
        out: set[str] = set()
        for pid in self.house.state.participants:
            state = self.hass.states.get(pid)
            if state is not None and state.state == "home" and self.availability(pid) == AVAILABLE:
                out.add(pid)
        return out

    def availability(self, pid: str) -> str:
        return self._availability.get(pid, AVAILABLE)

    @callback
    def set_availability(self, pid: str, value: str) -> None:
        if self._availability.get(pid, AVAILABLE) == value and pid in self._availability:
            return
        self._availability[pid] = value
        self._schedule_noop()

    def actor_for_user(self, user_id: str | None) -> str | None:
        if user_id is None:
            return None
        for p in self.house.state.participants.values():
            if p.user_id == user_id:
                return p.id
        return None

    # --- listeners -------------------------------------------------------------------

    @callback
    def add_listener(self, cb: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(cb)

        @callback
        def remove() -> None:
            if cb in self._listeners:
                self._listeners.remove(cb)

        return remove

    @callback
    def _notify(self) -> None:
        for cb in list(self._listeners):
            cb()
        async_dispatcher_send(self.hass, SIGNAL_CHANGED)
