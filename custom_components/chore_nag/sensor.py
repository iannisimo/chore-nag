"""Score and leader sensors."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity, SensorStateClass
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import ChoreNagConfigEntry
from .coordinator import ChoreNagCoordinator
from .entity import ChoreNagEntity, ParticipantEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ChoreNagConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    entities: list[SensorEntity] = []
    for pid in coordinator.participant_ids():
        entities.append(ScoreSensor(coordinator, pid, "points"))
        entities.append(ScoreSensor(coordinator, pid, "initiative"))
    entities.append(LeaderSensor(coordinator, "hardest_worker"))
    entities.append(LeaderSensor(coordinator, "most_independent"))
    async_add_entities(entities)


class ScoreSensor(ParticipantEntity, SensorEntity):
    """This month's points or initiative for one participant."""

    platform_domain = "sensor"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: ChoreNagCoordinator, pid: str, kind: str) -> None:
        super().__init__(coordinator, pid, kind, kind)
        self.kind = kind
        self._attr_icon = "mdi:star-circle" if kind == "points" else "mdi:lightbulb-on"

    @property
    def native_value(self) -> float:
        scores = self.coordinator.house.state.scores
        table = scores.points if self.kind == "points" else scores.initiative
        return table.get(self.pid, 0)


def _previous_month(month: str) -> str:
    year, mon = (int(x) for x in month.split("-"))
    year, mon = (year - 1, 12) if mon == 1 else (year, mon - 1)
    return f"{year:04d}-{mon:02d}"


class LeaderSensor(ChoreNagEntity, SensorEntity):
    """Current leader(s) for a title; last month's winners as an attribute."""

    def __init__(self, coordinator: ChoreNagCoordinator, title: str) -> None:
        super().__init__(coordinator)
        self.title = title
        self.entity_id = f"sensor.chore_nag_{title}"
        self._attr_unique_id = f"{coordinator.entry.entry_id}_{title}"
        self._attr_name = "chore-nag " + title.replace("_", " ").title()
        self._attr_icon = "mdi:trophy" if title == "hardest_worker" else "mdi:trophy-variant"

    def _table(self) -> dict[str, float]:
        scores = self.coordinator.house.state.scores
        return scores.points if self.title == "hardest_worker" else scores.initiative

    def _leaders(self) -> tuple[list[str], float | None]:
        # Same rules as the monthly award in the core rollover.
        table = self._table()
        if not table:
            return [], None
        best = max(table.values())
        if self.title == "hardest_worker" and best <= 0:
            return [], None
        if self.title == "most_independent" and all(v == 0 for v in table.values()):
            return [], None
        return sorted(pid for pid, v in table.items() if v == best), best

    @property
    def native_value(self) -> str:
        leaders, _ = self._leaders()
        if not leaders:
            return "none"
        participants = self.coordinator.house.state.participants
        return " & ".join(participants[p].name if p in participants else p for p in leaders)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        leaders, score = self._leaders()
        state = self.coordinator.house.state
        prev = _previous_month(state.scores.month)
        last = next(
            (e for e in reversed(state.hall_of_fame) if e.title == self.title and e.month == prev),
            None,
        )
        return {
            "leaders": leaders,
            "score": score,
            "last_month": None if last is None else {"month": last.month, "winners": list(last.winners)},
        }
